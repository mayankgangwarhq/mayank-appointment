import { Hono } from "hono";
import {
  adminExportHandler,
  adminLoginHandler,
  adminLogoutHandler,
  adminSessionHandler,
  adminStatsHandler,
} from "../controllers/admin.controller.js";
import {
  getAdminSettingsHandler,
  updateAdminSettingsHandler,
} from "../controllers/settings.controller.js";
import { AuthVariables, requireAdmin } from "../middleware/auth.js";
import { createRateLimiter } from "../middleware/rate-limit.js";

export const adminRoutes = new Hono<{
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
