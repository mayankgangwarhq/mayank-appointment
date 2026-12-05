import type { Context } from "hono";
import { MAX_PHOTO_SIZE_BYTES } from "../config/constants.js";
import { getEnvConfig, isDevelopmentEnv } from "../config/env.js";
import {
  createAppointmentRecord,
  deleteAppointmentByBookingId,
  getAppointmentByBookingId,
  getAppointmentPhotoData,
  getPublicAppointmentStatus,
  listAppointmentsAndStats,
  updateAppointmentByBookingId,
} from "../services/appointment.service.js";
import { sendBookingNotificationEmails } from "../services/email.service.js";
import { isLiveCameraEnabledOnServer } from "../services/settings.service.js";
import { DuplicateBookingError, handleServerError } from "../utils/errors.js";
import {
  parseAndValidatePhotoDataUrl,
  ValidatedPhotoPayload,
  validateImageBytes,
} from "../utils/photo.js";
import {
  BOOKING_ID_REGEX,
  createBookingSchema,
  isSafeBookingIdParam,
  updateBookingStatusSchema,
} from "../utils/validation.js";

function formValueToString(val: unknown): string {
  return typeof val === "string" ? val : "";
}

function getTodayIsoDateIST(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export async function createAppointmentHandler(c: Context) {
  const env = getEnvConfig();
  const isDev = isDevelopmentEnv(env);

  try {
    const contentType = c.req.header("content-type") ?? "";
    let rawPayload: Record<string, unknown> | null = null;
    let uploadedFile: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await c.req.formData().catch(() => null);
      if (!formData) {
        return c.json({ error: "Invalid multipart form submission." }, 400);
      }

      const photoEntry = formData.get("photo");
      if (
        photoEntry &&
        typeof photoEntry === "object" &&
        "arrayBuffer" in photoEntry &&
        photoEntry.size > 0
      ) {
        uploadedFile = photoEntry as File;
      }

      rawPayload = {
        fullName: formValueToString(formData.get("fullName")),
        whatsappNumber: formValueToString(formData.get("whatsappNumber")),
        email: formValueToString(formData.get("email")),
        company: formValueToString(formData.get("company")),
        meetingPurpose:
          formValueToString(formData.get("meetingPurpose")) || undefined,
        preferredDate: formValueToString(formData.get("preferredDate")),
        preferredTime: formValueToString(formData.get("preferredTime")),
        meetingMode:
          formValueToString(formData.get("meetingMode")) || undefined,
        meetingAgenda: formValueToString(formData.get("meetingAgenda")),
        photoConsent:
          formValueToString(formData.get("photoConsent")) === "true",
      };
    } else {
      const json = await c.req.json().catch(() => null);
      if (!json || typeof json !== "object") {
        return c.json({ error: "Invalid JSON request body." }, 400);
      }
      rawPayload = json as Record<string, unknown>;
    }

    const parsed = createBookingSchema.safeParse(rawPayload);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      return c.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Please check the highlighted fields.",
          fieldErrors,
        },
        400
      );
    }

    let validatedPhoto: ValidatedPhotoPayload | null = null;
    const hasPhotoAttachment = Boolean(
      uploadedFile || parsed.data.photoDataUrl.trim()
    );

    if (hasPhotoAttachment) {
      const cameraEnabled = await isLiveCameraEnabledOnServer(env);
      if (!cameraEnabled) {
        return c.json(
          {
            error:
              "Live Camera / Photo Capture is currently disabled by the administrator.",
          },
          403
        );
      }

      if (!parsed.data.photoConsent) {
        return c.json(
          {
            error:
              "Explicit consent is required to attach a live photo to your appointment.",
            fieldErrors: {
              photo:
                "Please confirm consent to attach your captured live photo.",
            },
          },
          400
        );
      }

      try {
        if (uploadedFile) {
          if (uploadedFile.size > MAX_PHOTO_SIZE_BYTES) {
            throw new Error(
              `Captured photo exceeds maximum allowed size of ${
                MAX_PHOTO_SIZE_BYTES / (1024 * 1024)
              } MB.`
            );
          }
          const bytes = new Uint8Array(await uploadedFile.arrayBuffer());
          validatedPhoto = validateImageBytes(bytes, uploadedFile.type);
        } else {
          validatedPhoto = parseAndValidatePhotoDataUrl(
            parsed.data.photoDataUrl.trim()
          );
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Invalid photo attachment.";
        return c.json(
          {
            error: msg,
            fieldErrors: { photo: msg },
          },
          400
        );
      }
    }

    const created = await createAppointmentRecord(
      env,
      parsed.data,
      validatedPhoto
    );

    const emailResult = await sendBookingNotificationEmails(env, created).catch(
      (err) => ({
        configured: false,
        customerSent: false,
        adminSent: false,
        error: err instanceof Error ? err.message : "Email send failed",
      })
    );

    return c.json(
      {
        message:
          "Your meeting request has been submitted and is currently PENDING review.",
        booking: {
          bookingId: created.bookingId,
          fullName: created.fullName,
          meetingPurpose: created.meetingPurpose,
          preferredDate: created.preferredDate,
          preferredTime: created.preferredTime,
          meetingMode: created.meetingMode,
          status: created.status,
          hasPhoto: created.hasPhoto,
          emailNotificationConfigured: emailResult.configured,
          createdAt: created.createdAt,
        },
      },
      201
    );
  } catch (error) {
    if (error instanceof DuplicateBookingError) {
      return c.json({ error: error.message }, 409);
    }
    const safe = handleServerError(
      "POST /api/appointments",
      error,
      "Unable to save your appointment right now. Please try again shortly.",
      isDev
    );
    return c.json({ error: safe.publicMessage }, safe.status as 500 | 503);
  }
}

export async function getPublicStatusHandler(c: Context) {
  const env = getEnvConfig();
  const isDev = isDevelopmentEnv(env);

  try {
    const paramId = c.req.param("id");
    const queryId = c.req.query("bookingId");
    const rawId = (paramId ?? queryId ?? "").trim().toUpperCase();

    if (!rawId || !BOOKING_ID_REGEX.test(rawId)) {
      return c.json(
        {
          error:
            "Enter a valid Booking ID in format MG-YYYYMMDD-XXXXXX (e.g. MG-20261205-AB23CD).",
        },
        400
      );
    }

    const booking = await getPublicAppointmentStatus(env, rawId);
    if (!booking) {
      return c.json(
        { error: "No appointment found with that Booking ID." },
        404
      );
    }

    return c.json({ booking });
  } catch (error) {
    const safe = handleServerError(
      "GET /api/appointments/status/:id",
      error,
      "Unable to check booking status right now.",
      isDev
    );
    return c.json({ error: safe.publicMessage }, safe.status as 500 | 503);
  }
}

export async function listAppointmentsHandler(c: Context) {
  const env = getEnvConfig();
  try {
    const search = c.req.query("search") ?? "";
    const status = c.req.query("status") ?? "ALL";
    const date = c.req.query("date") ?? "";
    const todayIST = getTodayIsoDateIST();

    const result = await listAppointmentsAndStats(
      env,
      { search, status, date },
      todayIST
    );

    return c.json(result);
  } catch (error) {
    const safe = handleServerError(
      "GET /api/appointments",
      error,
      "Failed to load appointments."
    );
    return c.json(
      { error: safe.adminMessage, errorCode: safe.errorCode },
      safe.status as 500 | 503
    );
  }
}

export async function getAppointmentByIdHandler(c: Context) {
  const env = getEnvConfig();
  try {
    const trimmedId = (c.req.param("id") ?? "").trim();
    if (!isSafeBookingIdParam(trimmedId)) {
      return c.json({ error: "Invalid Booking ID." }, 400);
    }

    const appointment = await getAppointmentByBookingId(env, trimmedId);
    if (!appointment) {
      return c.json({ error: "Appointment not found." }, 404);
    }

    return c.json({ appointment });
  } catch (error) {
    const safe = handleServerError(
      "GET /api/appointments/:id",
      error,
      "Failed to fetch appointment."
    );
    return c.json(
      { error: safe.adminMessage, errorCode: safe.errorCode },
      safe.status as 500 | 503
    );
  }
}

export async function updateAppointmentHandler(c: Context) {
  const env = getEnvConfig();
  try {
    const trimmedId = (c.req.param("id") ?? "").trim();
    if (!isSafeBookingIdParam(trimmedId)) {
      return c.json({ error: "Invalid Booking ID." }, 400);
    }

    const body = await c.req.json().catch(() => null);
    const parsed = updateBookingStatusSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid status update payload.",
        },
        400
      );
    }

    const updated = await updateAppointmentByBookingId(env, trimmedId, {
      status: parsed.data.status,
      adminNotes: parsed.data.adminNotes,
    });

    if (!updated) {
      return c.json({ error: "Appointment not found." }, 404);
    }

    return c.json({ appointment: updated });
  } catch (error) {
    const safe = handleServerError(
      "PATCH /api/appointments/:id",
      error,
      "Failed to update appointment."
    );
    return c.json(
      { error: safe.adminMessage, errorCode: safe.errorCode },
      safe.status as 500 | 503
    );
  }
}

export async function deleteAppointmentHandler(c: Context) {
  const env = getEnvConfig();
  try {
    const trimmedId = (c.req.param("id") ?? "").trim();
    if (!isSafeBookingIdParam(trimmedId)) {
      return c.json({ error: "Invalid Booking ID." }, 400);
    }

    const deleted = await deleteAppointmentByBookingId(env, trimmedId);
    if (!deleted) {
      return c.json({ error: "Appointment not found." }, 404);
    }

    return c.json({ ok: true, bookingId: trimmedId });
  } catch (error) {
    const safe = handleServerError(
      "DELETE /api/appointments/:id",
      error,
      "Failed to delete appointment."
    );
    return c.json(
      { error: safe.adminMessage, errorCode: safe.errorCode },
      safe.status as 500 | 503
    );
  }
}

export async function getAppointmentPhotoHandler(c: Context) {
  const env = getEnvConfig();
  try {
    const trimmedId = (c.req.param("id") ?? "").trim();
    if (!isSafeBookingIdParam(trimmedId)) {
      return c.json({ error: "Invalid Booking ID." }, 400);
    }

    const photo = await getAppointmentPhotoData(env, trimmedId);
    if (!photo) {
      return c.json({ error: "No photo attached to this appointment." }, 404);
    }

    const ext =
      photo.mimeType === "image/png"
        ? "png"
        : photo.mimeType === "image/webp"
        ? "webp"
        : "jpg";

    return new Response(Buffer.from(photo.bytes), {
      status: 200,
      headers: {
        "Content-Type": photo.mimeType,
        "Content-Length": String(photo.bytes.byteLength),
        "Content-Disposition": `inline; filename="${trimmedId}.${ext}"`,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    const safe = handleServerError(
      "GET /api/appointments/:id/photo",
      error,
      "Unable to load appointment photo."
    );
    return c.json(
      { error: safe.adminMessage, errorCode: safe.errorCode },
      safe.status as 500 | 503
    );
  }
}
