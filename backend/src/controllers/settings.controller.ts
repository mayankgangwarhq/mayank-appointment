import type { Context } from "hono";
import { getEnvConfig } from "../config/env.js";
import type { AuthVariables } from "../middleware/auth.js";
import {
  getLiveCameraSetting,
  updateLiveCameraSetting,
} from "../services/settings.service.js";
import { handleServerError } from "../utils/errors.js";
import { updateCameraSettingSchema } from "../utils/validation.js";

export async function getPublicCameraSettingHandler(c: Context) {
  const env = getEnvConfig();
  const setting = await getLiveCameraSetting(env);
  return c.json({
    liveCameraEnabled: setting.liveCameraEnabled,
  });
}

export async function getAdminSettingsHandler(
  c: Context<{ Variables: AuthVariables }>
) {
  const env = getEnvConfig();
  try {
    const setting = await getLiveCameraSetting(env);
    return c.json(setting);
  } catch (error) {
    const safe = handleServerError(
      "GET /api/admin/settings",
      error,
      "Failed to load settings."
    );
    return c.json(
      { error: safe.adminMessage, errorCode: safe.errorCode },
      safe.status as 500 | 503
    );
  }
}

export async function updateAdminSettingsHandler(
  c: Context<{ Variables: AuthVariables }>
) {
  const env = getEnvConfig();
  try {
    const body = await c.req.json().catch(() => null);
    const parsed = updateCameraSettingSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          error:
            "Invalid setting payload. Expected { liveCameraEnabled: boolean }.",
        },
        400
      );
    }

    const admin = c.get("admin");
    const updated = await updateLiveCameraSetting(
      env,
      parsed.data.liveCameraEnabled,
      admin.email
    );
    return c.json(updated);
  } catch (error) {
    const safe = handleServerError(
      "PATCH /api/admin/settings",
      error,
      "Failed to update Live Camera setting."
    );
    return c.json(
      { error: safe.adminMessage, errorCode: safe.errorCode },
      safe.status as 500 | 503
    );
  }
}
