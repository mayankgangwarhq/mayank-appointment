import { Db, MongoClient } from "mongodb";
import { AppEnv, requireMongoConfig } from "./env";

export const COLLECTIONS = {
  APPOINTMENTS: "appointments",
  APPOINTMENT_PHOTOS: "appointment_photos",
  APP_SETTINGS: "app_settings",
} as const;

let indexesInitialized = false;

async function ensureIndexesOnce(db: Db): Promise<void> {
  if (indexesInitialized) return;
  try {
    await Promise.all([
      db.collection(COLLECTIONS.APPOINTMENTS).createIndexes([
        { key: { bookingId: 1 }, unique: true, name: "bookingId_unique" },
        { key: { createdAt: -1 }, name: "createdAt_desc" },
        { key: { status: 1, preferredDate: 1 }, name: "status_preferredDate" },
        {
          key: { whatsappDigits: 1, preferredDate: 1, preferredTime: 1 },
          name: "duplicate_slot_lookup",
        },
      ]),
      db.collection(COLLECTIONS.APPOINTMENT_PHOTOS).createIndexes([
        { key: { bookingId: 1 }, unique: true, name: "photo_bookingId_unique" },
      ]),
      db.collection(COLLECTIONS.APP_SETTINGS).createIndexes([
        { key: { key: 1 }, unique: true, name: "setting_key_unique" },
      ]),
    ]);
    indexesInitialized = true;
  } catch (err) {
    // Do not block queries if index creation conflicts with an existing legacy index
    console.warn(
      "[ensureIndexesOnce] Non-fatal index check notice:",
      err instanceof Error ? err.message : String(err)
    );
    indexesInitialized = true;
  }
}

/**
 * Executes a database callback using a request-scoped MongoClient so TCP/TLS sockets
 * never leak across Cloudflare Worker request contexts.
 */
export async function withMongoDb<T>(
  env: AppEnv,
  fn: (db: Db) => Promise<T>,
  waitUntil?: (promise: Promise<unknown>) => void
): Promise<T> {
  const { uri, dbName } = requireMongoConfig(env);
  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 12000,
    connectTimeoutMS: 12000,
    maxPoolSize: 2,
    family: 4,
  });

  await client.connect();
  const db = client.db(dbName);

  try {
    await ensureIndexesOnce(db);
    return await fn(db);
  } finally {
    const closing = client.close().catch(() => undefined);
    if (waitUntil) {
      waitUntil(closing);
    } else {
      await closing;
    }
  }
}
