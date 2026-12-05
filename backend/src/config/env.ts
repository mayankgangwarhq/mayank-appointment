import { DatabaseConfigError } from "../utils/errors.js";

export interface AppEnv {
  NODE_ENV?: string;
  PORT?: string;
  MONGODB_URI?: string;
  MONGODB_DB_NAME?: string;
  SITE_NAME?: string;
  ALLOWED_ORIGINS?: string;
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD?: string;
  ADMIN_SESSION_SECRET?: string;
  ADMIN_NOTIFICATION_EMAIL?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  WHATSAPP_VERIFY_TOKEN?: string;
  WHATSAPP_APP_SECRET?: string;
}

export function getEnvConfig(): AppEnv {
  return {
    NODE_ENV: process.env.NODE_ENV,
    PORT: process.env.PORT,
    MONGODB_URI: process.env.MONGODB_URI,
    MONGODB_DB_NAME: process.env.MONGODB_DB_NAME,
    SITE_NAME: process.env.SITE_NAME,
    ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS,
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    ADMIN_SESSION_SECRET: process.env.ADMIN_SESSION_SECRET,
    ADMIN_NOTIFICATION_EMAIL: process.env.ADMIN_NOTIFICATION_EMAIL,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
    WHATSAPP_VERIFY_TOKEN: process.env.WHATSAPP_VERIFY_TOKEN,
    WHATSAPP_APP_SECRET: process.env.WHATSAPP_APP_SECRET,
  };
}

export function parseServerPort(rawPort = process.env.PORT, fallback = 8787): number {
  const parsed = Number(rawPort);
  if (Number.isInteger(parsed) && parsed > 0 && parsed <= 65535) {
    return parsed;
  }
  return fallback;
}

export function isDevelopmentEnv(env: AppEnv = getEnvConfig()): boolean {
  return env.NODE_ENV === "development" || env.NODE_ENV === "test";
}

export function validateMongoUri(raw: string | undefined): {
  ok: true;
  uri: string;
} | {
  ok: false;
  code: string;
  message: string;
} {
  const uri = raw?.trim() ?? "";

  if (!uri) {
    return {
      ok: false,
      code: "MONGODB_URI_MISSING",
      message:
        "MONGODB_URI is not set in backend/.env or Render Environment Variables.",
    };
  }

  if (!/^mongodb(?:\+srv)?:\/\//i.test(uri)) {
    return {
      ok: false,
      code: "MONGODB_URI_INVALID",
      message: "MONGODB_URI must start with mongodb+srv:// or mongodb://.",
    };
  }

  if (
    uri.includes("<") ||
    uri.includes(">") ||
    uri.includes("YOUR_PASSWORD") ||
    uri.includes("YOUR_CLUSTER") ||
    uri.includes("REPLACE_ME") ||
    uri.includes("example.mongodb.net")
  ) {
    return {
      ok: false,
      code: "MONGODB_URI_INVALID",
      message:
        "MONGODB_URI contains unremoved '<...>' brackets or placeholder text. Configure the real MongoDB Atlas connection string.",
    };
  }

  return { ok: true, uri };
}

export function requireMongoConfig(env: AppEnv = getEnvConfig()): {
  uri: string;
  dbName: string;
} {
  const check = validateMongoUri(env.MONGODB_URI);
  if (!check.ok) {
    throw new DatabaseConfigError(check.code, check.message);
  }
  const dbName = env.MONGODB_DB_NAME?.trim() || "meet_mayank_gangwar";
  return { uri: check.uri, dbName };
}

export function isMongoConfigured(env: AppEnv = getEnvConfig()): boolean {
  return validateMongoUri(env.MONGODB_URI).ok;
}

let warnedEmptyCors = false;

export function getAllowedOrigins(env: AppEnv = getEnvConfig()): string[] {
  const isDev = isDevelopmentEnv(env);
  const raw = env.ALLOWED_ORIGINS?.trim() ?? "";

  if (!raw) {
    if (isDev) {
      return ["http://localhost:3000", "http://127.0.0.1:3000"];
    }
    if (!warnedEmptyCors) {
      warnedEmptyCors = true;
      console.warn(
        "[CORS] ALLOWED_ORIGINS is empty in production; browser cross-origin requests will be rejected."
      );
    }
    return [];
  }

  return raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, "").toLowerCase())
    .filter((origin) => Boolean(origin) && (isDev || origin !== "*"));
}
