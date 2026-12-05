import { cors } from "hono/cors";
import { MiddlewareHandler } from "hono";
import { AppEnv, getAllowedOrigins } from "../config/env";

export const corsMiddleware: MiddlewareHandler<{ Bindings: AppEnv }> = (
  c,
  next
) => {
  const allowedOrigins = getAllowedOrigins(c.env);
  const handler = cors({
    origin: (origin) => {
      if (!origin) return undefined;
      const normalized = origin.replace(/\/+$/, "");
      if (allowedOrigins.includes("*")) {
        return normalized;
      }
      if (allowedOrigins.includes(normalized)) {
        return normalized;
      }
      return undefined;
    },
    allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
    exposeHeaders: ["Content-Disposition"],
    credentials: true,
    maxAge: 86400,
  });

  return handler(c, next);
};
