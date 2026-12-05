import { LIVE_CAMERA_SETTING_KEY } from "../config/constants.js";
import { COLLECTIONS, withMongoDb } from "../config/db.js";
import { AppEnv, getEnvConfig, isMongoConfigured } from "../config/env.js";
import type { AppSettingDocument } from "../models/appointment.model.js";
import { handleServerError } from "../utils/errors.js";

export interface LiveCameraSettingState {
  liveCameraEnabled: boolean;
  persisted: boolean;
  updatedAt: string | null;
  error?: string;
}

/**
 * Reads the persisted Live Camera toggle from MongoDB app_settings.
 * Returns ON (true) only when no saved setting document exists yet.
 */
export async function getLiveCameraSetting(
  env: AppEnv = getEnvConfig()
): Promise<LiveCameraSettingState> {
  if (!isMongoConfigured(env)) {
    return {
      liveCameraEnabled: true,
      persisted: false,
      updatedAt: null,
      error:
        "MONGODB_URI is not configured in backend/.env or Render Environment Variables.",
    };
  }

  try {
    return await withMongoDb(env, async (db) => {
      const doc = await db
        .collection<AppSettingDocument>(COLLECTIONS.APP_SETTINGS)
        .findOne(
          { key: LIVE_CAMERA_SETTING_KEY },
          { projection: { boolValue: 1, updatedAt: 1 } }
        );

      if (!doc) {
        return {
          liveCameraEnabled: true,
          persisted: false,
          updatedAt: null,
        };
      }

      return {
        liveCameraEnabled: Boolean(doc.boolValue),
        persisted: true,
        updatedAt: doc.updatedAt
          ? new Date(doc.updatedAt).toISOString()
          : null,
      };
    });
  } catch (err) {
    const safe = handleServerError(
      "getLiveCameraSetting",
      err,
      "Unable to read Live Camera setting from MongoDB."
    );
    return {
      liveCameraEnabled: true,
      persisted: false,
      updatedAt: null,
      error: safe.adminMessage,
    };
  }
}

export async function isLiveCameraEnabledOnServer(
  env: AppEnv = getEnvConfig()
): Promise<boolean> {
  const state = await getLiveCameraSetting(env);
  return state.liveCameraEnabled;
}

export async function updateLiveCameraSetting(
  env: AppEnv = getEnvConfig(),
  enabled: boolean,
  updatedBy: string
): Promise<LiveCameraSettingState> {
  return withMongoDb(env, async (db) => {
    const now = new Date();
    const updated = await db
      .collection<AppSettingDocument>(COLLECTIONS.APP_SETTINGS)
      .findOneAndUpdate(
        { key: LIVE_CAMERA_SETTING_KEY },
        {
          $set: {
            key: LIVE_CAMERA_SETTING_KEY,
            boolValue: enabled,
            updatedBy,
            updatedAt: now,
          },
          $setOnInsert: {
            createdAt: now,
          },
        },
        { upsert: true, returnDocument: "after" }
      );

    if (!updated) {
      throw new Error("Failed to persist Live Camera setting in MongoDB.");
    }

    return {
      liveCameraEnabled: Boolean(updated.boolValue),
      persisted: true,
      updatedAt: updated.updatedAt
        ? new Date(updated.updatedAt).toISOString()
        : null,
    };
  });
}
