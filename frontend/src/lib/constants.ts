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

export function formatTimeDisplay(time24: string): string {
  if (!/^\d{2}:\d{2}$/.test(time24)) return time24 || "-";
  const [hStr, mStr] = time24.split(":");
  const hour = Number(hStr);
  const period = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${String(hour12).padStart(2, "0")}:${mStr} ${period}`;
}

export function getTodayIsoDateIST(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
