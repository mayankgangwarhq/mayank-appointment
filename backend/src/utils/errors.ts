export class DatabaseConfigError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "DatabaseConfigError";
    this.code = code;
  }
}

export class DuplicateBookingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DuplicateBookingError";
  }
}

export interface SafeErrorInfo {
  status: number;
  publicMessage: string;
  adminMessage: string;
  errorCode: string;
}

function redactSensitiveText(text: string): string {
  return text
    .replace(/mongodb(?:\+srv)?:\/\/[^/\s]+/gi, "[MONGODB_URI_REDACTED]")
    .replace(
      /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g,
      "[REDACTED_JWT]"
    )
    .replace(/re_[A-Za-z0-9_-]+/g, "[REDACTED_KEY]");
}

function extractErrorCodeAndMessage(err: unknown): {
  code: string;
  message: string;
} {
  if (err instanceof DatabaseConfigError) {
    return { code: err.code, message: err.message };
  }
  if (typeof err === "object" && err !== null) {
    const rec = err as { code?: unknown; name?: unknown; message?: unknown };
    const code =
      typeof rec.code === "string" || typeof rec.code === "number"
        ? String(rec.code)
        : typeof rec.name === "string"
        ? rec.name
        : "INTERNAL_ERROR";
    const message =
      typeof rec.message === "string" && rec.message
        ? rec.message
        : "Unexpected server error";
    return { code, message };
  }
  return { code: "INTERNAL_ERROR", message: "Unexpected server error" };
}

/**
 * Logs redacted error diagnostics on the Worker and returns safe error messages.
 */
export function handleServerError(
  context: string,
  err: unknown,
  fallbackPublicMessage: string,
  isDev = false
): SafeErrorInfo {
  const { code, message } = extractErrorCodeAndMessage(err);
  const safeDetail = redactSensitiveText(message);

  console.error(`[${context}] code=${code} message=${safeDetail}`);

  let status = 500;
  let actionableHint = safeDetail;

  if (code === "MONGODB_URI_MISSING" || code === "MONGODB_URI_INVALID") {
    status = 503;
    actionableHint = safeDetail;
  } else if (
    code === "MongoServerSelectionError" ||
    code === "MongoNetworkError" ||
    safeDetail.includes("ECONNREFUSED") ||
    safeDetail.includes("ENOTFOUND") ||
    safeDetail.includes("timed out") ||
    safeDetail.includes("IP that isn't whitelisted")
  ) {
    status = 503;
    actionableHint =
      "Could not connect to MongoDB Atlas. Verify MONGODB_URI, DNS/network access, and confirm IP access (or 0.0.0.0/0) is active under Atlas Network Access.";
  } else if (
    code === "8000" ||
    code === "18" ||
    safeDetail.toLowerCase().includes("bad auth") ||
    safeDetail.toLowerCase().includes("authentication failed")
  ) {
    status = 503;
    actionableHint =
      "MongoDB authentication failed. Verify database credentials in MONGODB_URI.";
  }

  return {
    status,
    publicMessage: isDev
      ? `${fallbackPublicMessage} (${actionableHint})`
      : fallbackPublicMessage,
    adminMessage: actionableHint,
    errorCode: code,
  };
}
