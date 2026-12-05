import { z } from "zod";
import {
  BOOKING_STATUSES,
  MEETING_MODES,
  MEETING_PURPOSES,
} from "../config/constants.js";

const PHONE_REGEX = /^[+\d][\d\s\-().]{6,22}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
function isValidCalendarDate(value: string): boolean {
  if (!DATE_REGEX.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export const BOOKING_ID_REGEX =
  /^MG-\d{8}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/;

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, "");
}

export function isSafeBookingIdParam(value: string): boolean {
  return /^[A-Za-z0-9_-]{3,64}$/.test(value);
}

export const createBookingSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(100, "Full name must be 100 characters or fewer."),
  whatsappNumber: z
    .string()
    .trim()
    .min(7, "WhatsApp number is required.")
    .max(25, "WhatsApp number is too long.")
    .refine((val) => {
      if (!PHONE_REGEX.test(val)) return false;
      const digits = normalizePhoneDigits(val);
      return digits.length >= 7 && digits.length <= 15;
    }, "Please enter a valid WhatsApp number with country code (e.g. +91...)."),
  email: z
    .string()
    .trim()
    .max(160, "Email address is too long.")
    .refine(
      (val) => val === "" || z.string().email().safeParse(val).success,
      "Please enter a valid email address."
    )
    .optional()
    .default(""),
  company: z
    .string()
    .trim()
    .max(120, "Company / organization must be 120 characters or fewer.")
    .optional()
    .default(""),
  meetingPurpose: z
    .enum(MEETING_PURPOSES, {
      errorMap: () => ({ message: "Please select a valid meeting purpose." }),
    })
    .optional()
    .default("Business Meeting"),
  preferredDate: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || isValidCalendarDate(val),
      "Preferred date must be a valid calendar date in YYYY-MM-DD format."
    )
    .optional()
    .default(""),
  preferredTime: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || TIME_REGEX.test(val),
      "Preferred time must be in HH:MM (24-hour) format."
    )
    .optional()
    .default(""),
  meetingMode: z
    .enum(MEETING_MODES, {
      errorMap: () => ({ message: "Meeting mode must be Online or Offline." }),
    })
    .optional()
    .default("Online"),
  meetingAgenda: z
    .string()
    .trim()
    .max(1500, "Meeting agenda must be 1500 characters or fewer.")
    .optional()
    .default(""),
  photoConsent: z.boolean().optional().default(false),
  photoDataUrl: z.string().optional().default(""),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export const updateBookingStatusSchema = z.object({
  status: z.enum(BOOKING_STATUSES),
  adminNotes: z.string().trim().max(1000).optional(),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Enter a valid admin email."),
  password: z.string().min(1, "Password is required."),
});

export const updateCameraSettingSchema = z.object({
  liveCameraEnabled: z.boolean(),
});
