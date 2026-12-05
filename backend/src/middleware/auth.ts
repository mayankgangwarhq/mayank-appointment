import type { webcrypto } from "node:crypto";
import { Context, MiddlewareHandler } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import {
  ADMIN_COOKIE_NAME,
  SESSION_TTL_SECONDS,
} from "../config/constants.js";
import { AppEnv, getEnvConfig } from "../config/env.js";

export interface AdminSessionPayload {
  email: string;
  role: "admin";
}

export interface AuthVariables {
  admin: AdminSessionPayload;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input: string): Uint8Array | null {
  try {
    const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function constantTimeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function sha256(text: string): Promise<Uint8Array> {
  const buf = await crypto.subtle.digest("SHA-256", encoder.encode(text));
  return new Uint8Array(buf);
}

function hexToBytes(hex: string): Uint8Array | null {
  if (!/^[0-9a-fA-F]+$/.test(hex) || hex.length % 2 !== 0) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

async function importHmacKey(secret: string): Promise<webcrypto.CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

function getSessionSecret(env: AppEnv): string {
  const secret = env.ADMIN_SESSION_SECRET?.trim() ?? "";
  if (secret.length < 16) {
    throw new Error(
      "ADMIN_SESSION_SECRET is missing or shorter than 16 characters."
    );
  }
  return secret;
}

export async function createAdminSessionToken(
  env: AppEnv,
  email: string
): Promise<string> {
  const secret = getSessionSecret(env);
  const now = Math.floor(Date.now() / 1000);
  const headerSegment = toBase64Url(
    encoder.encode(JSON.stringify({ alg: "HS256", typ: "JWT" }))
  );
  const payloadSegment = toBase64Url(
    encoder.encode(
      JSON.stringify({
        email,
        role: "admin",
        iat: now,
        exp: now + SESSION_TTL_SECONDS,
      })
    )
  );
  const signingInput = `${headerSegment}.${payloadSegment}`;
  const key = await importHmacKey(secret);
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(signingInput)
  );
  const signatureSegment = toBase64Url(new Uint8Array(signature));
  return `${signingInput}.${signatureSegment}`;
}

export async function verifyAdminSessionToken(
  env: AppEnv,
  token: string
): Promise<AdminSessionPayload | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const [headerSeg, payloadSeg, sigSeg] = parts;
    const signatureBytes = fromBase64Url(sigSeg);
    if (!signatureBytes) return null;

    const secret = getSessionSecret(env);
    const key = await importHmacKey(secret);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      signatureBytes,
      encoder.encode(`${headerSeg}.${payloadSeg}`)
    );
    if (!valid) return null;

    const payloadBytes = fromBase64Url(payloadSeg);
    if (!payloadBytes) return null;

    const payload = JSON.parse(decoder.decode(payloadBytes)) as {
      email?: unknown;
      role?: unknown;
      exp?: unknown;
    };
    const now = Math.floor(Date.now() / 1000);
    if (
      payload.role !== "admin" ||
      typeof payload.email !== "string" ||
      !payload.email ||
      typeof payload.exp !== "number" ||
      payload.exp <= now
    ) {
      return null;
    }

    return { email: payload.email, role: "admin" };
  } catch {
    return null;
  }
}

export async function verifyAdminCredentials(
  env: AppEnv,
  email: string,
  password: string
): Promise<boolean> {
  const configuredEmail = env.ADMIN_EMAIL?.trim() ?? "";
  const configuredPassword = env.ADMIN_PASSWORD ?? "";

  if (!configuredEmail || !configuredPassword) {
    throw new Error(
      "Admin credentials (ADMIN_EMAIL / ADMIN_PASSWORD) are not configured."
    );
  }

  const emailDigestInput = await sha256(email.trim().toLowerCase());
  const emailDigestExpected = await sha256(configuredEmail.toLowerCase());
  const emailMatch = constantTimeEqualBytes(
    emailDigestInput,
    emailDigestExpected
  );

  let passwordMatch = false;
  if (configuredPassword.startsWith("pbkdf2_sha256$")) {
    const segments = configuredPassword.split("$");
    if (segments.length === 4) {
      const iterations = Number(segments[1]);
      const saltBytes = hexToBytes(segments[2]);
      const expectedHash = hexToBytes(segments[3]);
      if (
        Number.isFinite(iterations) &&
        iterations >= 10000 &&
        saltBytes &&
        expectedHash
      ) {
        const keyMaterial = await crypto.subtle.importKey(
          "raw",
          encoder.encode(password),
          "PBKDF2",
          false,
          ["deriveBits"]
        );
        const derivedBits = await crypto.subtle.deriveBits(
          {
            name: "PBKDF2",
            salt: saltBytes,
            iterations,
            hash: "SHA-256",
          },
          keyMaterial,
          expectedHash.length * 8
        );
        passwordMatch = constantTimeEqualBytes(
          new Uint8Array(derivedBits),
          expectedHash
        );
      }
    }
  } else {
    const passDigestInput = await sha256(password);
    const passDigestExpected = await sha256(configuredPassword);
    passwordMatch = constantTimeEqualBytes(passDigestInput, passDigestExpected);
  }

  return emailMatch && passwordMatch;
}

function isHttpsRequest(c: Context): boolean {
  const url = c.req.url;
  const proto = c.req.header("x-forwarded-proto") ?? "";
  return (
    url.startsWith("https://") ||
    proto.split(",")[0]?.trim().toLowerCase() === "https"
  );
}

export function setAdminSessionCookie(c: Context, token: string): void {
  const secure = isHttpsRequest(c);
  setCookie(c, ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: secure ? "None" : "Lax",
    secure,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearAdminSessionCookie(c: Context): void {
  const secure = isHttpsRequest(c);
  deleteCookie(c, ADMIN_COOKIE_NAME, {
    httpOnly: true,
    sameSite: secure ? "None" : "Lax",
    secure,
    path: "/",
  });
}

export const requireAdmin: MiddlewareHandler<{
  Variables: AuthVariables;
}> = async (c, next) => {
  const authHeader = c.req.header("authorization") ?? "";
  let token = "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    token = authHeader.slice(7).trim();
  }
  if (!token) {
    token = getCookie(c, ADMIN_COOKIE_NAME) ?? "";
  }

  if (!token) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const session = await verifyAdminSessionToken(getEnvConfig(), token);
  if (!session) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  c.set("admin", session);
  return next();
};
