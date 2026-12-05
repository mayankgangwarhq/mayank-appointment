import type { Context, MiddlewareHandler } from "hono";
import type { HttpBindings } from "@hono/node-server";

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateLimitEntry>();

function getClientIp(c: Context<{ Bindings: HttpBindings }>): string {
  const forwarded = c.req.header("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = c.req.header("x-real-ip")?.trim();
  if (realIp) return realIp;

  const cfIp = c.req.header("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const socketIp = c.env?.incoming?.socket?.remoteAddress;
  return socketIp || "local";
}

/**
 * In-memory sliding-window rate limiter protecting public booking,
 * status lookup, and admin login routes against abuse.
 */
export function createRateLimiter(options: {
  keyPrefix: string;
  windowMs: number;
  maxRequests: number;
}): MiddlewareHandler {
  return async (c, next) => {
    const now = Date.now();
    const key = `${options.keyPrefix}:${getClientIp(
      c as Context<{ Bindings: HttpBindings }>
    )}`;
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
