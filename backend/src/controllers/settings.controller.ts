import type { Context } from "hono";
import type { AppEnv } from "../config/env";
import type { AuthVariables } from "../middleware/auth";
import {
  getLiveCameraSetting,
  updateLiveCameraSetting,
} from "../services/settings.service";
import { handleServerError } from "../utils/errors";
import { updateCameraSettingSchema } from "../utils/validation";
import { getWaitUntil } from "./health.controller";

export async function getPublicCameraSettingHandler(
  c: Context<{ Bindings: AppEnv }>
) {
  const setting = await getLiveCameraSetting(c.env, getWaitUntil(c));
  return c.json({
    liveCameraEnabled: setting.liveCameraEnabled,
  });
}

export async function getAdminSettingsHandler(
  c: Context<{ Bindings: AppEnv; Variables: AuthVariables }>
) {
  try {
    const setting = await getLiveCameraSetting(c.env, getWaitUntil(c));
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
  c: Context<{ Bindings: AppEnv; Variables: AuthVariables }>
) {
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
      c.env,
      parsed.data.liveCameraEnabled,
      admin.email,
      getWaitUntil(c)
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
