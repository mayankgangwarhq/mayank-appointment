import { Binary, Db } from "mongodb";
import { COLLECTIONS, withMongoDb } from "../config/db";
import {
  ALLOWED_PHOTO_MIME_TYPES,
  AllowedPhotoMimeType,
  BOOKING_STATUSES,
  BookingStatus,
} from "../config/constants";
import type { AppEnv } from "../config/env";
import {
  AppointmentDocument,
  AppointmentPhotoDocument,
  AppointmentStats,
  PublicBookingStatusSummary,
  SerializedAppointment,
  serializeAppointment,
} from "../models/appointment.model";
import { generateBookingId } from "../utils/booking-id";
import { DuplicateBookingError } from "../utils/errors";
import type { ValidatedPhotoPayload } from "../utils/photo";
import { CreateBookingInput, normalizePhoneDigits } from "../utils/validation";

export interface AppointmentFilters {
  search?: string;
  status?: string;
  date?: string;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildAppointmentFilterQuery(
  filters: AppointmentFilters
): Record<string, unknown> {
  const query: Record<string, unknown> = {};

  const status = (filters.status ?? "ALL").trim().toUpperCase();
  if (
    status !== "ALL" &&
    (BOOKING_STATUSES as readonly string[]).includes(status)
  ) {
    query.status = status;
  }

  const date = (filters.date ?? "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    query.preferredDate = date;
  }

  const rawSearch = (filters.search ?? "").trim().slice(0, 100);
  if (rawSearch) {
    const regex = new RegExp(escapeRegex(rawSearch), "i");
    const digitsOnly = rawSearch.replace(/\D/g, "");
    const orClauses: Record<string, unknown>[] = [
      { fullName: regex },
      { whatsappNumber: regex },
      { bookingId: regex },
      { email: regex },
      { company: regex },
    ];
    if (digitsOnly.length >= 3) {
      orClauses.push({ whatsappDigits: new RegExp(escapeRegex(digitsOnly)) });
    }
    query.$or = orClauses;
  }

  return query;
}

function extractBinaryBytes(raw: Binary | Uint8Array): Uint8Array {
  if (raw instanceof Binary) {
    return new Uint8Array(
      raw.buffer.buffer,
      raw.buffer.byteOffset,
      raw.position
    );
  }
  if (raw instanceof Uint8Array) {
    return raw;
  }
  const maybeBinary = raw as unknown as {
    buffer?: Uint8Array;
    position?: number;
  };
  if (maybeBinary.buffer instanceof Uint8Array) {
    const len = maybeBinary.position ?? maybeBinary.buffer.byteLength;
    return maybeBinary.buffer.subarray(0, len);
  }
  throw new Error("Unsupported stored photo format.");
}

async function assertNoDuplicateBooking(
  db: Db,
  input: CreateBookingInput,
  whatsappDigits: string
): Promise<void> {
  const appointments = db.collection<AppointmentDocument>(
    COLLECTIONS.APPOINTMENTS
  );

  if (input.preferredDate && input.preferredTime) {
    const slotMatch = await appointments.findOne(
      {
        whatsappDigits,
        preferredDate: input.preferredDate,
        preferredTime: input.preferredTime,
        status: { $in: ["PENDING", "CONFIRMED"] },
      },
      { projection: { bookingId: 1 } }
    );

    if (slotMatch) {
      throw new DuplicateBookingError(
        "An active appointment request for this date and time has already been submitted."
      );
    }
  }

  const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
  const recentMatch = await appointments.findOne(
    {
      whatsappDigits,
      meetingPurpose: input.meetingPurpose,
      preferredDate: input.preferredDate,
      preferredTime: input.preferredTime,
      createdAt: { $gte: twoMinutesAgo },
    },
    { projection: { bookingId: 1 } }
  );

  if (recentMatch) {
    throw new DuplicateBookingError(
      "Your meeting request was just submitted. Please wait a moment before submitting again."
    );
  }
}

export async function checkDatabaseHealth(
  env: AppEnv,
  waitUntil?: (promise: Promise<unknown>) => void
): Promise<{ database: string }> {
  return withMongoDb(
    env,
    async (db) => {
      await db.command({ ping: 1 });
      return { database: db.databaseName };
    },
    waitUntil
  );
}

export async function createAppointmentRecord(
  env: AppEnv,
  input: CreateBookingInput,
  validatedPhoto?: ValidatedPhotoPayload | null,
  waitUntil?: (promise: Promise<unknown>) => void
): Promise<SerializedAppointment> {
  return withMongoDb(
    env,
    async (db) => {
      const appointments = db.collection<AppointmentDocument>(
        COLLECTIONS.APPOINTMENTS
      );
      const photos = db.collection<AppointmentPhotoDocument>(
        COLLECTIONS.APPOINTMENT_PHOTOS
      );
      const whatsappDigits = normalizePhoneDigits(input.whatsappNumber);

      await assertNoDuplicateBooking(db, input, whatsappDigits);

      let insertedDoc: AppointmentDocument | null = null;

      for (let attempt = 0; attempt < 3; attempt++) {
        const bookingId = generateBookingId();
        const now = new Date();
        const candidate: AppointmentDocument = {
          bookingId,
          fullName: input.fullName,
          whatsappNumber: input.whatsappNumber,
          whatsappDigits,
          email: input.email,
          company: input.company,
          meetingPurpose: input.meetingPurpose,
          preferredDate: input.preferredDate,
          preferredTime: input.preferredTime,
          meetingMode: input.meetingMode,
          meetingAgenda: input.meetingAgenda,
          status: "PENDING",
          adminNotes: "",
          hasPhoto: false,
          photoMimeType: null,
          photoSizeBytes: null,
          photoConsent: false,
          photoCapturedAt: null,
          createdAt: now,
          updatedAt: now,
        };

        try {
          const result = await appointments.insertOne(candidate);
          insertedDoc = { ...candidate, _id: result.insertedId };
          break;
        } catch (err: unknown) {
          const isDuplicateKey =
            typeof err === "object" &&
            err !== null &&
            "code" in err &&
            (err as { code?: number }).code === 11000;
          if (!isDuplicateKey || attempt === 2) {
            throw err;
          }
        }
      }

      if (!insertedDoc) {
        throw new Error("Could not allocate a unique Booking ID.");
      }

      if (!validatedPhoto) {
        return serializeAppointment(insertedDoc);
      }

      let uploaded = false;
      try {
        const photoNow = new Date();
        await photos.updateOne(
          { bookingId: insertedDoc.bookingId },
          {
            $set: {
              bookingId: insertedDoc.bookingId,
              data: new Binary(validatedPhoto.bytes),
              mimeType: validatedPhoto.mimeType,
              sizeBytes: validatedPhoto.sizeBytes,
              updatedAt: photoNow,
            },
            $setOnInsert: {
              createdAt: photoNow,
            },
          },
          { upsert: true }
        );
        uploaded = true;

        const updated = await appointments.findOneAndUpdate(
          { bookingId: insertedDoc.bookingId },
          {
            $set: {
              hasPhoto: true,
              photoMimeType: validatedPhoto.mimeType,
              photoSizeBytes: validatedPhoto.sizeBytes,
              photoConsent: true,
              photoCapturedAt: photoNow,
              updatedAt: photoNow,
            },
          },
          { returnDocument: "after" }
        );

        if (!updated) {
          throw new Error("Failed to link photo with appointment.");
        }

        return serializeAppointment(updated);
      } catch (err) {
        if (uploaded) {
          await photos
            .deleteOne({ bookingId: insertedDoc.bookingId })
            .catch(() => undefined);
        }
        await appointments
          .deleteOne({ bookingId: insertedDoc.bookingId })
          .catch(() => undefined);
        throw err;
      }
    },
    waitUntil
  );
}

export async function getPublicAppointmentStatus(
  env: AppEnv,
  bookingId: string,
  waitUntil?: (promise: Promise<unknown>) => void
): Promise<PublicBookingStatusSummary | null> {
  return withMongoDb(
    env,
    async (db) => {
      const doc = await db
        .collection<AppointmentDocument>(COLLECTIONS.APPOINTMENTS)
        .findOne(
          { bookingId },
          {
            projection: {
              bookingId: 1,
              status: 1,
              meetingPurpose: 1,
              meetingMode: 1,
              preferredDate: 1,
              preferredTime: 1,
              createdAt: 1,
              updatedAt: 1,
            },
          }
        );

      if (!doc) return null;

      return {
        bookingId: doc.bookingId,
        status: doc.status,
        meetingPurpose: doc.meetingPurpose,
        meetingMode: doc.meetingMode,
        preferredDate: doc.preferredDate || "",
        preferredTime: doc.preferredTime || "",
        createdAt: new Date(doc.createdAt).toISOString(),
        updatedAt: new Date(doc.updatedAt).toISOString(),
      };
    },
    waitUntil
  );
}

export async function getAppointmentByBookingId(
  env: AppEnv,
  bookingId: string,
  waitUntil?: (promise: Promise<unknown>) => void
): Promise<SerializedAppointment | null> {
  return withMongoDb(
    env,
    async (db) => {
      const doc = await db
        .collection<AppointmentDocument>(COLLECTIONS.APPOINTMENTS)
        .findOne({ bookingId });
      return doc ? serializeAppointment(doc) : null;
    },
    waitUntil
  );
}

export async function listAppointments(
  env: AppEnv,
  filters: AppointmentFilters,
  limit = 500,
  waitUntil?: (promise: Promise<unknown>) => void
): Promise<SerializedAppointment[]> {
  return withMongoDb(
    env,
    async (db) => {
      const query = buildAppointmentFilterQuery(filters);
      const cursor = db
        .collection<AppointmentDocument>(COLLECTIONS.APPOINTMENTS)
        .find(query)
        .sort({ createdAt: -1 });
      if (limit > 0) {
        cursor.limit(limit);
      }
      const docs = await cursor.toArray();
      return docs.map(serializeAppointment);
    },
    waitUntil
  );
}

export async function getAppointmentStats(
  env: AppEnv,
  todayIST: string,
  waitUntil?: (promise: Promise<unknown>) => void
): Promise<AppointmentStats> {
  return withMongoDb(
    env,
    async (db) => {
      const col = db.collection<AppointmentDocument>(COLLECTIONS.APPOINTMENTS);
      const [
        totalAppointments,
        pendingAppointments,
        confirmedAppointments,
        declinedAppointments,
        todayAppointments,
      ] = await Promise.all([
        col.countDocuments({}),
        col.countDocuments({ status: "PENDING" }),
        col.countDocuments({ status: "CONFIRMED" }),
        col.countDocuments({ status: "DECLINED" }),
        col.countDocuments({ preferredDate: todayIST }),
      ]);

      return {
        totalAppointments,
        pendingAppointments,
        confirmedAppointments,
        declinedAppointments,
        todayAppointments,
        todayDate: todayIST,
      };
    },
    waitUntil
  );
}

export async function listAppointmentsAndStats(
  env: AppEnv,
  filters: AppointmentFilters,
  todayIST: string,
  waitUntil?: (promise: Promise<unknown>) => void
): Promise<{
  appointments: SerializedAppointment[];
  stats: AppointmentStats;
}> {
  return withMongoDb(
    env,
    async (db) => {
      const col = db.collection<AppointmentDocument>(COLLECTIONS.APPOINTMENTS);
      const query = buildAppointmentFilterQuery(filters);

      const [
        docs,
        totalAppointments,
        pendingAppointments,
        confirmedAppointments,
        declinedAppointments,
        todayAppointments,
      ] = await Promise.all([
        col.find(query).sort({ createdAt: -1 }).limit(500).toArray(),
        col.countDocuments({}),
        col.countDocuments({ status: "PENDING" }),
        col.countDocuments({ status: "CONFIRMED" }),
        col.countDocuments({ status: "DECLINED" }),
        col.countDocuments({ preferredDate: todayIST }),
      ]);

      return {
        appointments: docs.map(serializeAppointment),
        stats: {
          totalAppointments,
          pendingAppointments,
          confirmedAppointments,
          declinedAppointments,
          todayAppointments,
          todayDate: todayIST,
        },
      };
    },
    waitUntil
  );
}

export async function updateAppointmentByBookingId(
  env: AppEnv,
  bookingId: string,
  patch: {
    status: BookingStatus;
    adminNotes?: string;
  },
  waitUntil?: (promise: Promise<unknown>) => void
): Promise<SerializedAppointment | null> {
  return withMongoDb(
    env,
    async (db) => {
      const updateFields: Record<string, unknown> = {
        status: patch.status,
        updatedAt: new Date(),
      };
      if (typeof patch.adminNotes === "string") {
        updateFields.adminNotes = patch.adminNotes;
      }

      const updated = await db
        .collection<AppointmentDocument>(COLLECTIONS.APPOINTMENTS)
        .findOneAndUpdate(
          { bookingId },
          { $set: updateFields },
          { returnDocument: "after" }
        );

      return updated ? serializeAppointment(updated) : null;
    },
    waitUntil
  );
}

export async function deleteAppointmentByBookingId(
  env: AppEnv,
  bookingId: string,
  waitUntil?: (promise: Promise<unknown>) => void
): Promise<boolean> {
  return withMongoDb(
    env,
    async (db) => {
      const deleted = await db
        .collection<AppointmentDocument>(COLLECTIONS.APPOINTMENTS)
        .findOneAndDelete({ bookingId });

      if (!deleted) return false;

      if (deleted.hasPhoto) {
        await db
          .collection<AppointmentPhotoDocument>(COLLECTIONS.APPOINTMENT_PHOTOS)
          .deleteOne({ bookingId })
          .catch(() => undefined);
      }

      return true;
    },
    waitUntil
  );
}

export async function getAppointmentPhotoData(
  env: AppEnv,
  bookingId: string,
  waitUntil?: (promise: Promise<unknown>) => void
): Promise<{
  bytes: Uint8Array;
  mimeType: AllowedPhotoMimeType;
} | null> {
  return withMongoDb(
    env,
    async (db) => {
      const record = await db
        .collection<AppointmentDocument>(COLLECTIONS.APPOINTMENTS)
        .findOne(
          { bookingId },
          { projection: { bookingId: 1, hasPhoto: 1, photoMimeType: 1 } }
        );

      if (!record || !record.hasPhoto) {
        return null;
      }

      const photoDoc = await db
        .collection<AppointmentPhotoDocument>(COLLECTIONS.APPOINTMENT_PHOTOS)
        .findOne({ bookingId });

      if (!photoDoc || !photoDoc.data) {
        return null;
      }

      const mimeType = (ALLOWED_PHOTO_MIME_TYPES as readonly string[]).includes(
        photoDoc.mimeType
      )
        ? photoDoc.mimeType
        : "image/jpeg";

      return {
        bytes: extractBinaryBytes(photoDoc.data),
        mimeType,
      };
    },
    waitUntil
  );
}
