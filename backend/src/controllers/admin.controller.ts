import type { Context } from "hono";
import { BOOKING_STATUSES, SESSION_TTL_SECONDS } from "../config/constants";
import type { AppEnv } from "../config/env";
import {
  AuthVariables,
  clearAdminSessionCookie,
  createAdminSessionToken,
  setAdminSessionCookie,
  verifyAdminCredentials,
} from "../middleware/auth";
import {
  getAppointmentStats,
  listAppointments,
} from "../services/appointment.service";
import { handleServerError } from "../utils/errors";
import {
  ExportFilter,
  generateAppointmentsWorkbookBytes,
} from "../utils/excel-export";
import { adminLoginSchema } from "../utils/validation";
import { getWaitUntil } from "./health.controller";

function getTodayIsoDateIST(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export async function adminLoginHandler(c: Context<{ Bindings: AppEnv }>) {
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
      c.env,
      parsed.data.email,
      parsed.data.password
    );
    if (!isValid) {
      return c.json({ error: "Invalid email or password." }, 401);
    }

    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    const token = await createAdminSessionToken(c.env, normalizedEmail);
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

export async function adminLogoutHandler(c: Context<{ Bindings: AppEnv }>) {
  clearAdminSessionCookie(c);
  return c.json({ ok: true });
}

export async function adminSessionHandler(
  c: Context<{ Bindings: AppEnv; Variables: AuthVariables }>
) {
  const admin = c.get("admin");
  return c.json({
    ok: true,
    email: admin.email,
    role: admin.role,
  });
}

export async function adminStatsHandler(
  c: Context<{ Bindings: AppEnv; Variables: AuthVariables }>
) {
  try {
    const stats = await getAppointmentStats(
      c.env,
      getTodayIsoDateIST(),
      getWaitUntil(c)
    );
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
  c: Context<{ Bindings: AppEnv; Variables: AuthVariables }>
) {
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
      c.env,
      {
        status: filter,
        search,
        date,
      },
      0,
      getWaitUntil(c)
    );

    const workbookBytes = generateAppointmentsWorkbookBytes(appointments, filter);
    const todayStamp = getTodayIsoDateIST();
    const filename = `Meet-Mayank-Gangwar-${filter.toLowerCase()}-${todayStamp}.xlsx`;

    return new Response(workbookBytes, {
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
