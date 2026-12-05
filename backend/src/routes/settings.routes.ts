import { Hono } from "hono";
import { getPublicCameraSettingHandler } from "../controllers/settings.controller.js";

export const settingsRoutes = new Hono();

settingsRoutes.get("/camera", getPublicCameraSettingHandler);
