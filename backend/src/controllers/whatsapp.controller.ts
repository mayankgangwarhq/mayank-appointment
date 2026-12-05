import crypto from "node:crypto";
import type { Context } from "hono";
import { getEnvConfig } from "../config/env.js";

function timingSafeTextEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyMetaPayloadSignature(
  rawBody: string,
  signatureHeader: string | undefined,
  appSecret: string
): boolean {
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) {
    return false;
  }
  const providedHex = signatureHeader.slice("sha256=".length).trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(providedHex)) {
    return false;
  }
  const expectedHex = crypto
    .createHmac("sha256", appSecret)
    .update(rawBody, "utf8")
    .digest("hex");

  return crypto.timingSafeEqual(
    Buffer.from(providedHex, "hex"),
    Buffer.from(expectedHex, "hex")
  );
}

interface WhatsAppEventSummary {
  object: string;
  entries: number;
  changes: number;
  messages: number;
  statuses: number;
}

function summarizeWebhookPayload(payload: Record<string, unknown>): WhatsAppEventSummary {
  const object =
    typeof payload.object === "string" ? payload.object : "unknown";
  const entries = Array.isArray(payload.entry) ? payload.entry : [];

  let changesCount = 0;
  let messagesCount = 0;
  let statusesCount = 0;

  for (const entry of entries) {
    if (!entry || typeof entry !== "object") continue;
    const changes = (entry as { changes?: unknown }).changes;
    if (!Array.isArray(changes)) continue;

    changesCount += changes.length;
    for (const change of changes) {
      if (!change || typeof change !== "object") continue;
      const value = (change as { value?: unknown }).value;
      if (!value || typeof value !== "object") continue;

      const messages = (value as { messages?: unknown }).messages;
      const statuses = (value as { statuses?: unknown }).statuses;
      if (Array.isArray(messages)) messagesCount += messages.length;
      if (Array.isArray(statuses)) statusesCount += statuses.length;
    }
  }

  return {
    object,
    entries: entries.length,
    changes: changesCount,
    messages: messagesCount,
    statuses: statusesCount,
  };
}

/**
 * Meta WhatsApp Cloud API GET webhook verification handler.
 * Validates hub.mode, hub.verify_token against WHATSAPP_VERIFY_TOKEN,
 * and returns hub.challenge as plain text with HTTP 200 (or HTTP 403 on failure).
 */
export async function verifyWhatsAppWebhookHandler(c: Context) {
  const env = getEnvConfig();
  const expectedToken = env.WHATSAPP_VERIFY_TOKEN?.trim() ?? "";

  const mode = c.req.query("hub.mode") ?? "";
  const verifyToken = c.req.query("hub.verify_token") ?? "";
  const challenge = c.req.query("hub.challenge") ?? "";

  if (!expectedToken) {
    console.warn(
      "[WhatsApp Webhook] Verification rejected: WHATSAPP_VERIFY_TOKEN is not configured."
    );
    return c.text("Forbidden", 403);
  }

  if (
    mode === "subscribe" &&
    challenge.length > 0 &&
    verifyToken.length > 0 &&
    timingSafeTextEqual(verifyToken, expectedToken)
  ) {
    console.info("[WhatsApp Webhook] Subscription verified successfully.");
    return c.text(challenge, 200);
  }

  console.warn(
    `[WhatsApp Webhook] Verification rejected (modePresent=${Boolean(mode)}, challengePresent=${Boolean(challenge)}).`
  );
  return c.text("Forbidden", 403);
}

/**
 * Meta WhatsApp Cloud API POST webhook event receiver.
 * Verifies optional X-Hub-Signature-256 when WHATSAPP_APP_SECRET is set,
 * logs redacted delivery/message counts, and acknowledges quickly with HTTP 200.
 */
export async function receiveWhatsAppWebhookHandler(c: Context) {
  const env = getEnvConfig();
  const rawBody = await c.req.text();

  const appSecret = env.WHATSAPP_APP_SECRET?.trim() ?? "";
  if (appSecret) {
    const sig = c.req.header("x-hub-signature-256");
    if (!verifyMetaPayloadSignature(rawBody, sig, appSecret)) {
      console.warn("[WhatsApp Webhook] POST rejected: invalid X-Hub-Signature-256.");
      return c.json({ error: "Invalid webhook signature." }, 403);
    }
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return c.json({ error: "Invalid JSON webhook payload." }, 400);
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return c.json({ error: "Webhook payload must be a JSON object." }, 400);
  }

  const summary = summarizeWebhookPayload(parsed as Record<string, unknown>);
  console.info(
    `[WhatsApp Webhook] Event received object=${summary.object} entries=${summary.entries} changes=${summary.changes} messages=${summary.messages} statuses=${summary.statuses}`
  );

  return c.json(
    {
      ok: true,
      status: "EVENT_RECEIVED",
      summary,
    },
    200
  );
}
