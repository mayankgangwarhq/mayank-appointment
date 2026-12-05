import { Hono } from "hono";
import type { AppEnv } from "../config/env";
import { getPublicCameraSettingHandler } from "../controllers/settings.controller";

export const settingsRoutes = new Hono<{ Bindings: AppEnv }>();

settingsRoutes.get("/camera", getPublicCameraSettingHandler);
