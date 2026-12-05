import assert from "node:assert/strict";
import crypto from "node:crypto";
import { afterEach, describe, it } from "node:test";
import app from "../dist/index.js";

const ORIGINAL_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN;
const ORIGINAL_APP_SECRET = process.env.WHATSAPP_APP_SECRET;

afterEach(() => {
  if (ORIGINAL_TOKEN === undefined) delete process.env.WHATSAPP_VERIFY_TOKEN;
  else process.env.WHATSAPP_VERIFY_TOKEN = ORIGINAL_TOKEN;

  if (ORIGINAL_APP_SECRET === undefined) delete process.env.WHATSAPP_APP_SECRET;
  else process.env.WHATSAPP_APP_SECRET = ORIGINAL_APP_SECRET;
});

describe("Meta WhatsApp Webhook (/api/whatsapp/webhook)", () => {
  it("returns hub.challenge as plain text with HTTP 200 when hub.mode=subscribe and hub.verify_token matches WHATSAPP_VERIFY_TOKEN", async () => {
    process.env.WHATSAPP_VERIFY_TOKEN = "test-whatsapp-verify-token";

    const res = await app.request(
      "http://localhost/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=test-whatsapp-verify-token&hub.challenge=1158201444"
    );

    assert.equal(res.status, 200);
    assert.ok((res.headers.get("content-type") || "").includes("text/plain"));
    assert.equal(await res.text(), "1158201444");
  });

  it("returns HTTP 403 when hub.verify_token does not match WHATSAPP_VERIFY_TOKEN", async () => {
    process.env.WHATSAPP_VERIFY_TOKEN = "test-whatsapp-verify-token";

    const res = await app.request(
      "http://localhost/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=wrong-token&hub.challenge=1158201444"
    );

    assert.equal(res.status, 403);
  });

  it("returns HTTP 403 when hub.mode is not subscribe or hub.challenge is missing", async () => {
    process.env.WHATSAPP_VERIFY_TOKEN = "test-whatsapp-verify-token";

    const badMode = await app.request(
      "http://localhost/api/whatsapp/webhook?hub.mode=unsubscribe&hub.verify_token=test-whatsapp-verify-token&hub.challenge=1158201444"
    );
    assert.equal(badMode.status, 403);

    const missingChallenge = await app.request(
      "http://localhost/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=test-whatsapp-verify-token"
    );
    assert.equal(missingChallenge.status, 403);
  });

  it("returns HTTP 403 when WHATSAPP_VERIFY_TOKEN is unset even with empty query params", async () => {
    delete process.env.WHATSAPP_VERIFY_TOKEN;

    const res = await app.request(
      "http://localhost/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=&hub.challenge=12345"
    );

    assert.equal(res.status, 403);
  });

  it("handles POST webhook event payloads with HTTP 200 and summarizes message/status counts", async () => {
    delete process.env.WHATSAPP_APP_SECRET;

    const samplePayload = {
      object: "whatsapp_business_account",
      entry: [
        {
          id: "1234567890",
          changes: [
            {
              field: "messages",
              value: {
                messaging_product: "whatsapp",
                messages: [{ id: "wamid.1", type: "text", text: { body: "Hi" } }],
                statuses: [{ id: "wamid.0", status: "delivered" }],
              },
            },
          ],
        },
      ],
    };

    const res = await app.request("http://localhost/api/whatsapp/webhook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(samplePayload),
    });

    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.ok, true);
    assert.equal(data.status, "EVENT_RECEIVED");
    assert.deepEqual(data.summary, {
      object: "whatsapp_business_account",
      entries: 1,
      changes: 1,
      messages: 1,
      statuses: 1,
    });
  });

  it("rejects malformed JSON on POST /api/whatsapp/webhook with HTTP 400", async () => {
    delete process.env.WHATSAPP_APP_SECRET;

    const res = await app.request("http://localhost/api/whatsapp/webhook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{invalid-json",
    });

    assert.equal(res.status, 400);
  });

  it("enforces optional X-Hub-Signature-256 verification when WHATSAPP_APP_SECRET is configured", async () => {
    process.env.WHATSAPP_APP_SECRET = "test-app-secret";
    const body = JSON.stringify({ object: "whatsapp_business_account", entry: [] });
    const sig =
      "sha256=" +
      crypto
        .createHmac("sha256", "test-app-secret")
        .update(body, "utf8")
        .digest("hex");

    const bad = await app.request("http://localhost/api/whatsapp/webhook", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Hub-Signature-256": "sha256=" + "0".repeat(64),
      },
      body,
    });
    assert.equal(bad.status, 403);

    const good = await app.request("http://localhost/api/whatsapp/webhook", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Hub-Signature-256": sig,
      },
      body,
    });
    assert.equal(good.status, 200);
  });

  it("preserves existing API root route without regression", async () => {
    const res = await app.request("http://localhost/");
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.health, "/api/health");
  });
});
