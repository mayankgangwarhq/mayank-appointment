import { MiddlewareHandler } from "hono";
import type { AppEnv } from "../config/env";

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateLimitEntry>();

function getClientIp(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip")?.trim() ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local"
  );
}

/**
 * Per-isolate sliding-window rate limiter protecting public booking,
 * status lookup, and admin login routes against abuse.
 */
export function createRateLimiter(options: {
  keyPrefix: string;
  windowMs: number;
  maxRequests: number;
}): MiddlewareHandler<{ Bindings: AppEnv }> {
  return async (c, next) => {
    const now = Date.now();
    const key = `${options.keyPrefix}:${getClientIp(c.req.raw)}`;
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      if (buckets.size > 5000) {
        buckets.clear();
      }
      buckets.set(key, {
        count: 1,
        resetAt: now + options.windowMs,
      });
      return next();
    }

    if (existing.count >= options.maxRequests) {
      const retrySeconds = Math.max(
        1,
        Math.ceil((existing.resetAt - now) / 1000)
      );
      c.header("Retry-After", String(retrySeconds));
      return c.json(
        {
          error: "Too many requests. Please wait a moment before trying again.",
        },
        429
      );
    }

    existing.count += 1;
    return next();
  };
}
