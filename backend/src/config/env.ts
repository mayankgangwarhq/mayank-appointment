import { DatabaseConfigError } from "../utils/errors";

export interface AppEnv {
  MONGODB_URI?: string;
  MONGODB_DB_NAME?: string;
  SITE_NAME?: string;
  ENVIRONMENT?: string;
  ALLOWED_ORIGINS?: string;
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD?: string;
  ADMIN_SESSION_SECRET?: string;
  ADMIN_NOTIFICATION_EMAIL?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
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
      message: "MONGODB_URI is not set in Worker secrets or .dev.vars.",
    };
  }

  if (!/^mongodb(?:\+srv)?:\/\//i.test(uri)) {
    return {
      ok: false,
      code: "MONGODB_URI_INVALID",
      message:
        "MONGODB_URI must start with mongodb+srv:// or mongodb://.",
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

export function requireMongoConfig(env: AppEnv): {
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

export function isMongoConfigured(env: AppEnv): boolean {
  return validateMongoUri(env.MONGODB_URI).ok;
}

export function getAllowedOrigins(env: AppEnv): string[] {
  const raw = env.ALLOWED_ORIGINS?.trim() ?? "";
  if (!raw) {
    return [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "http://localhost:8788",
    ];
  }
  return raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}
