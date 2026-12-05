import type { Binary, ObjectId } from "mongodb";
import type {
  AllowedPhotoMimeType,
  BookingStatus,
  MeetingMode,
  MeetingPurpose,
} from "../config/constants.js";

export interface AppointmentDocument {
  _id?: ObjectId;
  bookingId: string;
  fullName: string;
  whatsappNumber: string;
  whatsappDigits: string;
  email: string;
  company: string;
  meetingPurpose: MeetingPurpose;
  preferredDate: string;
  preferredTime: string;
  meetingMode: MeetingMode;
  meetingAgenda: string;
  status: BookingStatus;
  adminNotes: string;
  hasPhoto: boolean;
  photoMimeType: string | null;
  photoSizeBytes: number | null;
  photoConsent: boolean;
  photoCapturedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AppointmentPhotoDocument {
  _id?: ObjectId;
  bookingId: string;
  data: Binary | Uint8Array;
  mimeType: AllowedPhotoMimeType;
  sizeBytes: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface AppSettingDocument {
  _id?: ObjectId;
  key: string;
  boolValue: boolean;
  updatedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface SerializedAppointment {
  id: string;
  bookingId: string;
  fullName: string;
  whatsappNumber: string;
  email: string;
  company: string;
  meetingPurpose: MeetingPurpose;
  preferredDate: string;
  preferredTime: string;
  meetingMode: MeetingMode;
  meetingAgenda: string;
  status: BookingStatus;
  adminNotes: string;
  hasPhoto: boolean;
  photoMimeType: string | null;
  photoSizeBytes: number | null;
  photoConsent: boolean;
  photoCapturedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicBookingStatusSummary {
  bookingId: string;
  status: BookingStatus;
  meetingPurpose: MeetingPurpose;
  meetingMode: MeetingMode;
  preferredDate: string;
  preferredTime: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentStats {
  totalAppointments: number;
  pendingAppointments: number;
  confirmedAppointments: number;
  declinedAppointments: number;
  cancelledAppointments: number;
  todayAppointments: number;
  todayDate: string;
}

export function serializeAppointment(
  doc: AppointmentDocument
): SerializedAppointment {
  const id = doc._id ? doc._id.toString() : doc.bookingId;

  return {
    id,
    bookingId: doc.bookingId,
    fullName: doc.fullName,
    whatsappNumber: doc.whatsappNumber,
    email: doc.email ?? "",
    company: doc.company ?? "",
    meetingPurpose: doc.meetingPurpose,
    preferredDate: doc.preferredDate ?? "",
    preferredTime: doc.preferredTime ?? "",
    meetingMode: doc.meetingMode,
    meetingAgenda: doc.meetingAgenda ?? "",
    status: doc.status,
    adminNotes: doc.adminNotes ?? "",
    hasPhoto: Boolean(doc.hasPhoto),
    photoMimeType: doc.photoMimeType ?? null,
    photoSizeBytes: doc.photoSizeBytes ?? null,
    photoConsent: Boolean(doc.photoConsent),
    photoCapturedAt: doc.photoCapturedAt
      ? new Date(doc.photoCapturedAt).toISOString()
      : null,
    createdAt: doc.createdAt
      ? new Date(doc.createdAt).toISOString()
      : new Date().toISOString(),
    updatedAt: doc.updatedAt
      ? new Date(doc.updatedAt).toISOString()
      : new Date().toISOString(),
  };
}
