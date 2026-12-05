import { Db, MongoClient } from "mongodb";
import { AppEnv, getEnvConfig, requireMongoConfig } from "./env.js";

export const COLLECTIONS = {
  APPOINTMENTS: "appointments",
  APPOINTMENT_PHOTOS: "appointment_photos",
  APP_SETTINGS: "app_settings",
} as const;

let cachedUri = "";
let clientPromise: Promise<MongoClient> | null = null;
let cachedClient: MongoClient | null = null;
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
 * Maintains a persistent, pooled MongoClient connection across requests
 * for the Render Node.js web service, automatically recovering if URI changes
 * or initial connection fails.
 */
export async function getMongoClient(
  env: AppEnv = getEnvConfig()
): Promise<MongoClient> {
  const { uri } = requireMongoConfig(env);

  if (clientPromise && cachedUri === uri) {
    return clientPromise;
  }

  if (cachedClient && cachedUri !== uri) {
    await cachedClient.close().catch(() => undefined);
    cachedClient = null;
    clientPromise = null;
    indexesInitialized = false;
  }

  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 12000,
    connectTimeoutMS: 12000,
    socketTimeoutMS: 45000,
    maxPoolSize: 10,
    minPoolSize: 1,
    family: 4,
  });

  cachedUri = uri;
  clientPromise = client
    .connect()
    .then((connected) => {
      cachedClient = connected;
      return connected;
    })
    .catch((err) => {
      clientPromise = null;
      cachedClient = null;
      throw err;
    });

  return clientPromise;
}

export async function getMongoDb(env: AppEnv = getEnvConfig()): Promise<Db> {
  const { dbName } = requireMongoConfig(env);
  const client = await getMongoClient(env);
  const db = client.db(dbName);
  await ensureIndexesOnce(db);
  return db;
}

export async function withMongoDb<T>(
  env: AppEnv,
  fn: (db: Db) => Promise<T>
): Promise<T> {
  const db = await getMongoDb(env);
  return fn(db);
}

export async function closeMongoClient(): Promise<void> {
  if (cachedClient) {
    const target = cachedClient;
    cachedClient = null;
    clientPromise = null;
    indexesInitialized = false;
    await target.close().catch(() => undefined);
  }
}
