import { Hono } from "hono";
import type { AppEnv } from "../config/env";
import {
  adminExportHandler,
  adminLoginHandler,
  adminLogoutHandler,
  adminSessionHandler,
  adminStatsHandler,
} from "../controllers/admin.controller";
import {
  getAdminSettingsHandler,
  updateAdminSettingsHandler,
} from "../controllers/settings.controller";
import { AuthVariables, requireAdmin } from "../middleware/auth";
import { createRateLimiter } from "../middleware/rate-limit";

export const adminRoutes = new Hono<{
  Bindings: AppEnv;
  Variables: AuthVariables;
}>();

const loginLimiter = createRateLimiter({
  keyPrefix: "admin-login",
  windowMs: 15 * 60 * 1000,
  maxRequests: 25,
});

// Auth endpoints
adminRoutes.post("/login", loginLimiter, adminLoginHandler);
adminRoutes.post("/logout", adminLogoutHandler);
adminRoutes.get("/session", requireAdmin, adminSessionHandler);

// Dashboard analytics & exports
adminRoutes.get("/stats", requireAdmin, adminStatsHandler);
adminRoutes.get("/export", requireAdmin, adminExportHandler);

// Admin settings (Live Camera ON/OFF toggle)
adminRoutes.get("/settings", requireAdmin, getAdminSettingsHandler);
adminRoutes.patch("/settings", requireAdmin, updateAdminSettingsHandler);
