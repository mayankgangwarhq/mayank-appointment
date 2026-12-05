import type { Context } from "hono";
import { BOOKING_STATUSES, SESSION_TTL_SECONDS } from "../config/constants.js";
import { getEnvConfig } from "../config/env.js";
import {
  AuthVariables,
  clearAdminSessionCookie,
  createAdminSessionToken,
  setAdminSessionCookie,
  verifyAdminCredentials,
} from "../middleware/auth.js";
import {
  getAppointmentStats,
  listAppointments,
} from "../services/appointment.service.js";
import { handleServerError } from "../utils/errors.js";
import {
  ExportFilter,
  generateAppointmentsWorkbookBytes,
} from "../utils/excel-export.js";
import { adminLoginSchema } from "../utils/validation.js";

function getTodayIsoDateIST(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export async function adminLoginHandler(c: Context) {
  const env = getEnvConfig();
  try {
    const body = await c.req.json().catch(() => null);
    const parsed = adminLoginSchema.safeParse(body);

    if (!parsed.success) {
      return c.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Please enter a valid email and password.",
        },
        400
      );
    }

    const isValid = await verifyAdminCredentials(
      env,
      parsed.data.email,
      parsed.data.password
    );
    if (!isValid) {
      return c.json({ error: "Invalid email or password." }, 401);
    }

    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    const token = await createAdminSessionToken(env, normalizedEmail);
    setAdminSessionCookie(c, token);

    return c.json({
      ok: true,
      email: normalizedEmail,
      token,
      expiresIn: SESSION_TTL_SECONDS,
    });
  } catch (error) {
    console.error("[POST /api/admin/login]", error);
    return c.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to sign in right now.",
      },
      500
    );
  }
}

export async function adminLogoutHandler(c: Context) {
  clearAdminSessionCookie(c);
  return c.json({ ok: true });
}

export async function adminSessionHandler(
  c: Context<{ Variables: AuthVariables }>
) {
  const admin = c.get("admin");
  return c.json({
    ok: true,
    email: admin.email,
    role: admin.role,
  });
}

export async function adminStatsHandler(
  c: Context<{ Variables: AuthVariables }>
) {
  const env = getEnvConfig();
  try {
    const stats = await getAppointmentStats(env, getTodayIsoDateIST());
    return c.json({ stats });
  } catch (error) {
    const safe = handleServerError(
      "GET /api/admin/stats",
      error,
      "Failed to fetch dashboard statistics."
    );
    return c.json(
      { error: safe.adminMessage, errorCode: safe.errorCode },
      safe.status as 500 | 503
    );
  }
}

export async function adminExportHandler(
  c: Context<{ Variables: AuthVariables }>
) {
  const env = getEnvConfig();
  try {
    const rawStatus = (c.req.query("status") ?? "ALL").trim().toUpperCase();
    const filter: ExportFilter = (
      BOOKING_STATUSES as readonly string[]
    ).includes(rawStatus)
      ? (rawStatus as ExportFilter)
      : "ALL";

    const search = c.req.query("search") ?? "";
    const date = c.req.query("date") ?? "";

    const appointments = await listAppointments(
      env,
      {
        status: filter,
        search,
        date,
      },
      0
    );

    const workbookBytes = generateAppointmentsWorkbookBytes(appointments, filter);
    const todayStamp = getTodayIsoDateIST();
    const filename = `Meet-Mayank-Gangwar-${filter.toLowerCase()}-${todayStamp}.xlsx`;

    return new Response(Buffer.from(workbookBytes), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(workbookBytes.byteLength),
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    const safe = handleServerError(
      "GET /api/admin/export",
      error,
      "Failed to export Excel workbook."
    );
    return c.json(
      { error: safe.adminMessage, errorCode: safe.errorCode },
      safe.status as 500 | 503
    );
  }
}
