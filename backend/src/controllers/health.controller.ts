import type { Context } from "hono";
import { getEnvConfig, isDevelopmentEnv } from "../config/env.js";
import { checkDatabaseHealth } from "../services/appointment.service.js";
import { isEmailNotificationConfigured } from "../services/email.service.js";
import { handleServerError } from "../utils/errors.js";

export async function healthCheckHandler(c: Context) {
  const env = getEnvConfig();
  const adminAuthConfigured = Boolean(
    env.ADMIN_EMAIL?.trim() &&
      env.ADMIN_PASSWORD &&
      env.ADMIN_SESSION_SECRET &&
      env.ADMIN_SESSION_SECRET.length >= 16
  );
  const emailNotificationConfigured = isEmailNotificationConfigured(env);

  try {
    const { database } = await checkDatabaseHealth(env);
    return c.json(
      {
        ok: true,
        status: "healthy",
        runtime: "nodejs",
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
      isDevelopmentEnv(env)
    );
    return c.json(
      {
        ok: false,
        status: "unhealthy",
        runtime: "nodejs",
        databaseProvider: "mongodb",
        database: env.MONGODB_DB_NAME?.trim() || "meet_mayank_gangwar",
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
