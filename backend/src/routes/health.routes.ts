import { Hono } from "hono";
import { healthCheckHandler } from "../controllers/health.controller.js";

export const healthRoutes = new Hono();

healthRoutes.get("/", healthCheckHandler);
