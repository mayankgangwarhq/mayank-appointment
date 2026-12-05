import "dotenv/config";
import { serve } from "@hono/node-server";
import { closeMongoClient } from "./config/db.js";
import {
  getEnvConfig,
  isMongoConfigured,
  parseServerPort,
} from "./config/env.js";
import app from "./index.js";

const env = getEnvConfig();
const port = parseServerPort(env.PORT, 8787);

const server = serve(
  {
    fetch: app.fetch,
    port,
    hostname: "0.0.0.0",
  },
  (info) => {
    console.log(
      `[Meet Mayank Gangwar API] Listening on http://${info.address}:${info.port} (NODE_ENV=${env.NODE_ENV || "development"}, mongoConfigured=${isMongoConfigured(env)})`
    );
  }
);

async function shutdown(signal: string): Promise<void> {
  console.log(
    `[Meet Mayank Gangwar API] Received ${signal}, shutting down gracefully...`
  );
  server.close(async () => {
    await closeMongoClient();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
