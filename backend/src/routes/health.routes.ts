import { Hono } from "hono";
import type { AppEnv } from "../config/env";
import { healthCheckHandler } from "../controllers/health.controller";

export const healthRoutes = new Hono<{ Bindings: AppEnv }>();

healthRoutes.get("/", healthCheckHandler);
