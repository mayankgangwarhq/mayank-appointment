import type { Context } from "hono";
import type { AppEnv } from "../config/env";
import { checkDatabaseHealth } from "../services/appointment.service";
import { isEmailNotificationConfigured } from "../services/email.service";
import { handleServerError } from "../utils/errors";

export function getWaitUntil(
  c: Context
): ((promise: Promise<unknown>) => void) | undefined {
  try {
    return c.executionCtx?.waitUntil?.bind(c.executionCtx);
  } catch {
    return undefined;
  }
}

export async function healthCheckHandler(c: Context<{ Bindings: AppEnv }>) {
  const adminAuthConfigured = Boolean(
    c.env.ADMIN_EMAIL?.trim() &&
      c.env.ADMIN_PASSWORD &&
      c.env.ADMIN_SESSION_SECRET &&
      c.env.ADMIN_SESSION_SECRET.length >= 16
  );
  const emailNotificationConfigured = isEmailNotificationConfigured(c.env);

  try {
    const { database } = await checkDatabaseHealth(c.env, getWaitUntil(c));
    return c.json(
      {
        ok: true,
        status: "healthy",
        databaseProvider: "mongodb",
        database,
        adminAuthConfigured,
        emailNotificationConfigured,
        timestamp: new Date().toISOString(),
      },
      200
    );
  } catch (error) {
    const safe = handleServerError(
      "GET /api/health",
      error,
      "Database health check failed.",
      c.env.ENVIRONMENT !== "production"
    );
    return c.json(
      {
        ok: false,
        status: "unhealthy",
        database: c.env.MONGODB_DB_NAME?.trim() || "meet_mayank_gangwar",
        adminAuthConfigured,
        emailNotificationConfigured,
        errorCode: safe.errorCode,
        error: safe.adminMessage,
        timestamp: new Date().toISOString(),
      },
      safe.status as 500 | 503
    );
  }
}
