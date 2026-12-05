import { cors } from "hono/cors";
import { MiddlewareHandler } from "hono";
import {
  getAllowedOrigins,
  getEnvConfig,
  isDevelopmentEnv,
} from "../config/env.js";

export const corsMiddleware: MiddlewareHandler = (c, next) => {
  const env = getEnvConfig();
  const isDev = isDevelopmentEnv(env);
  const allowedOrigins = getAllowedOrigins(env);

  const handler = cors({
    origin: (origin) => {
      if (!origin) return undefined;
      const cleanOrigin = origin.trim().replace(/\/+$/, "");
      const normalized = cleanOrigin.toLowerCase();
      if (isDev && allowedOrigins.includes("*")) {
        return cleanOrigin;
      }
      if (allowedOrigins.includes(normalized)) {
        return cleanOrigin;
      }
      return undefined;
    },
    allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization", "Accept"],
    exposeHeaders: ["Content-Disposition"],
    credentials: true,
    maxAge: 86400,
  });

  return handler(c, next);
};
