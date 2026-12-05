import { Hono } from "hono";
import type { AppEnv } from "./config/env";
import { SITE_NAME } from "./config/constants";
import { AuthVariables } from "./middleware/auth";
import { corsMiddleware } from "./middleware/cors";
import { adminRoutes } from "./routes/admin.routes";
import { appointmentsRoutes } from "./routes/appointments.routes";
import { healthRoutes } from "./routes/health.routes";
import { settingsRoutes } from "./routes/settings.routes";
import { handleServerError } from "./utils/errors";

const app = new Hono<{
  Bindings: AppEnv;
  Variables: AuthVariables;
}>();

app.use("/api/*", corsMiddleware);

app.get("/", (c) =>
  c.json({
    service: `${SITE_NAME} API`,
    runtime: "cloudflare-workers",
    status: "running",
    health: "/api/health",
  })
);

app.route("/api/health", healthRoutes);
app.route("/api/appointments", appointmentsRoutes);
app.route("/api/admin", adminRoutes);
app.route("/api/settings", settingsRoutes);

app.notFound((c) => c.json({ error: "API route not found." }, 404));

app.onError((err, c) => {
  const safe = handleServerError(
    "Worker.onError",
    err,
    "Unexpected internal server error.",
    c.env.ENVIRONMENT !== "production"
  );
  return c.json({ error: safe.publicMessage }, safe.status as 500 | 503);
});

export default app;
