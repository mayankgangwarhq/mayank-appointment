import { Hono } from "hono";
import { SITE_NAME } from "./config/constants.js";
import { isDevelopmentEnv } from "./config/env.js";
import { AuthVariables } from "./middleware/auth.js";
import { corsMiddleware } from "./middleware/cors.js";
import { adminRoutes } from "./routes/admin.routes.js";
import { appointmentsRoutes } from "./routes/appointments.routes.js";
import { healthRoutes } from "./routes/health.routes.js";
import { settingsRoutes } from "./routes/settings.routes.js";
import { whatsappRoutes } from "./routes/whatsapp.routes.js";
import { handleServerError } from "./utils/errors.js";

const app = new Hono<{
  Variables: AuthVariables;
}>();

app.use("/api/*", corsMiddleware);

app.get("/", (c) =>
  c.json({
    service: `${SITE_NAME} API`,
    runtime: "nodejs",
    status: "running",
    health: "/api/health",
  })
);

app.route("/api/health", healthRoutes);
app.route("/api/appointments", appointmentsRoutes);
app.route("/api/admin", adminRoutes);
app.route("/api/settings", settingsRoutes);
app.route("/api/whatsapp", whatsappRoutes);

app.notFound((c) => c.json({ error: "API route not found." }, 404));

app.onError((err, c) => {
  const safe = handleServerError(
    "Server.onError",
    err,
    "Unexpected internal server error.",
    isDevelopmentEnv()
  );
  return c.json({ error: safe.publicMessage }, safe.status as 500 | 503);
});

export default app;
