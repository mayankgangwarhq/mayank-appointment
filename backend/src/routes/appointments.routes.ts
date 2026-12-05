import { Hono } from "hono";
import type { AppEnv } from "../config/env";
import {
  createAppointmentHandler,
  deleteAppointmentHandler,
  getAppointmentByIdHandler,
  getAppointmentPhotoHandler,
  getPublicStatusHandler,
  listAppointmentsHandler,
  updateAppointmentHandler,
} from "../controllers/appointments.controller";
import { AuthVariables, requireAdmin } from "../middleware/auth";
import { createRateLimiter } from "../middleware/rate-limit";

export const appointmentsRoutes = new Hono<{
  Bindings: AppEnv;
  Variables: AuthVariables;
}>();

const bookingCreateLimiter = createRateLimiter({
  keyPrefix: "booking-create",
  windowMs: 10 * 60 * 1000,
  maxRequests: 30,
});

const statusLookupLimiter = createRateLimiter({
  keyPrefix: "status-lookup",
  windowMs: 5 * 60 * 1000,
  maxRequests: 60,
});

// Public routes
appointmentsRoutes.post("/", bookingCreateLimiter, createAppointmentHandler);
appointmentsRoutes.get("/status", statusLookupLimiter, getPublicStatusHandler);
appointmentsRoutes.get(
  "/status/:id",
  statusLookupLimiter,
  getPublicStatusHandler
);

// Protected admin routes
appointmentsRoutes.get("/", requireAdmin, listAppointmentsHandler);
appointmentsRoutes.get("/:id/photo", requireAdmin, getAppointmentPhotoHandler);
appointmentsRoutes.get("/:id", requireAdmin, getAppointmentByIdHandler);
appointmentsRoutes.patch("/:id", requireAdmin, updateAppointmentHandler);
appointmentsRoutes.delete("/:id", requireAdmin, deleteAppointmentHandler);
