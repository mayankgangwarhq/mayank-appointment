export const SITE_NAME = "Meet Mayank Gangwar";

export const MEETING_PURPOSES = [
  "Business Meeting",
  "Startup Discussion",
  "Collaboration",
  "Partnership",
  "Networking",
  "Personal Meeting",
  "Other",
] as const;

export type MeetingPurpose = (typeof MEETING_PURPOSES)[number];

export const MEETING_MODES = ["Online", "Offline"] as const;

export type MeetingMode = (typeof MEETING_MODES)[number];

export const BOOKING_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "DECLINED",
  "CANCELLED",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const PREFERRED_TIME_SLOTS = [
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
  "17:30",
  "18:00",
  "18:30",
  "19:00",
] as const;

export const LIVE_CAMERA_SETTING_KEY = "live_camera_enabled";
export const MAX_PHOTO_SIZE_BYTES = 3 * 1024 * 1024; // 3 MB

export const ALLOWED_PHOTO_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedPhotoMimeType = (typeof ALLOWED_PHOTO_MIME_TYPES)[number];

export const ADMIN_COOKIE_NAME = "mmg_admin_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours
