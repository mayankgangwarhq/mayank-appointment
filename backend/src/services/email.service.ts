import type { AppEnv } from "../config/env.js";
import type { SerializedAppointment } from "../models/appointment.model.js";
import { formatTimeDisplay } from "../utils/excel-export.js";

export interface EmailPayload {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface BookingEmailResult {
  configured: boolean;
  customerSent: boolean;
  adminSent: boolean;
  error?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatSchedule(appointment: SerializedAppointment): {
  dateLabel: string;
  timeLabel: string;
} {
  return {
    dateLabel: appointment.preferredDate || "Flexible / To be decided",
    timeLabel: appointment.preferredTime
      ? `${formatTimeDisplay(appointment.preferredTime)} IST`
      : "Flexible / To be decided",
  };
}

export function isEmailNotificationConfigured(env: AppEnv): boolean {
  return Boolean(env.RESEND_API_KEY?.trim() && env.EMAIL_FROM?.trim());
}

function buildCustomerConfirmationEmail(
  appointment: SerializedAppointment
): EmailPayload {
  const { dateLabel, timeLabel } = formatSchedule(appointment);
  const subject = `Appointment Request Received — ${appointment.bookingId}`;

  const text = [
    `Hi ${appointment.fullName},`,
    "",
    "Thank you for requesting a meeting with Mayank Gangwar.",
    "",
    `Booking ID: ${appointment.bookingId}`,
    `Status: ${appointment.status}`,
    `Purpose: ${appointment.meetingPurpose}`,
    `Mode: ${appointment.meetingMode}`,
    `Preferred Date: ${dateLabel}`,
    `Preferred Time: ${timeLabel}`,
    "",
    "Every request is manually reviewed before confirmation. Mayank will confirm via WhatsApp or email shortly.",
  ].join("\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0F172A; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #E2E8F0; border-radius: 12px;">
      <h2 style="margin: 0 0 8px; color: #0F172A;">Appointment Request Received</h2>
      <p style="margin: 0 0 16px; color: #475569;">Hi ${escapeHtml(appointment.fullName)}, thank you for submitting your meeting request with <strong>Mayank Gangwar</strong>.</p>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0; background: #F8FAFC; border-radius: 8px;">
        <tr><td style="padding: 8px 12px; color: #64748B;">Booking ID</td><td style="padding: 8px 12px; font-weight: 700;">${escapeHtml(appointment.bookingId)}</td></tr>
        <tr><td style="padding: 8px 12px; color: #64748B;">Booking Status</td><td style="padding: 8px 12px; font-weight: 700; color: #B45309;">${escapeHtml(appointment.status)}</td></tr>
        <tr><td style="padding: 8px 12px; color: #64748B;">Purpose</td><td style="padding: 8px 12px;">${escapeHtml(appointment.meetingPurpose)} (${escapeHtml(appointment.meetingMode)})</td></tr>
        <tr><td style="padding: 8px 12px; color: #64748B;">Appointment Date</td><td style="padding: 8px 12px;">${escapeHtml(dateLabel)}</td></tr>
        <tr><td style="padding: 8px 12px; color: #64748B;">Appointment Time</td><td style="padding: 8px 12px;">${escapeHtml(timeLabel)}</td></tr>
      </table>
      <p style="margin: 16px 0 0; font-size: 13px; color: #64748B;">All appointments start in PENDING status and are manually reviewed before confirmation.</p>
    </div>
  `.trim();

  return { to: appointment.email, subject, text, html };
}

function buildAdminNotificationEmail(
  appointment: SerializedAppointment,
  adminRecipient: string
): EmailPayload {
  const { dateLabel, timeLabel } = formatSchedule(appointment);
  const subject = `New Appointment Request: ${appointment.fullName} (${appointment.bookingId})`;

  const text = [
    "New appointment request received on Meet Mayank Gangwar.",
    "",
    `Booking ID: ${appointment.bookingId}`,
    `Status: ${appointment.status}`,
    `Customer Name: ${appointment.fullName}`,
    `Customer Email: ${appointment.email || "Not provided"}`,
    `WhatsApp / Phone: ${appointment.whatsappNumber}`,
    `Company: ${appointment.company || "Not provided"}`,
    `Purpose: ${appointment.meetingPurpose} (${appointment.meetingMode})`,
    `Appointment Date: ${dateLabel}`,
    `Appointment Time: ${timeLabel}`,
    `Agenda: ${appointment.meetingAgenda || "Not provided"}`,
  ].join("\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0F172A; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #E2E8F0; border-radius: 12px;">
      <h2 style="margin: 0 0 8px; color: #059669;">New Appointment Request</h2>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0; background: #F8FAFC; border-radius: 8px;">
        <tr><td style="padding: 8px 12px; color: #64748B;">Booking ID</td><td style="padding: 8px 12px; font-weight: 700;">${escapeHtml(appointment.bookingId)}</td></tr>
        <tr><td style="padding: 8px 12px; color: #64748B;">Customer Name</td><td style="padding: 8px 12px; font-weight: 600;">${escapeHtml(appointment.fullName)}</td></tr>
        <tr><td style="padding: 8px 12px; color: #64748B;">Email</td><td style="padding: 8px 12px;">${escapeHtml(appointment.email || "Not provided")}</td></tr>
        <tr><td style="padding: 8px 12px; color: #64748B;">Phone / WhatsApp</td><td style="padding: 8px 12px;">${escapeHtml(appointment.whatsappNumber)}</td></tr>
        <tr><td style="padding: 8px 12px; color: #64748B;">Appointment Date</td><td style="padding: 8px 12px;">${escapeHtml(dateLabel)}</td></tr>
        <tr><td style="padding: 8px 12px; color: #64748B;">Appointment Time</td><td style="padding: 8px 12px;">${escapeHtml(timeLabel)}</td></tr>
        <tr><td style="padding: 8px 12px; color: #64748B;">Purpose & Mode</td><td style="padding: 8px 12px;">${escapeHtml(appointment.meetingPurpose)} (${escapeHtml(appointment.meetingMode)})</td></tr>
        <tr><td style="padding: 8px 12px; color: #64748B;">Agenda</td><td style="padding: 8px 12px;">${escapeHtml(appointment.meetingAgenda || "Not provided")}</td></tr>
      </table>
    </div>
  `.trim();

  return { to: adminRecipient, subject, text, html };
}

async function sendViaResend(
  env: AppEnv,
  payload: EmailPayload
): Promise<boolean> {
  const apiKey = env.RESEND_API_KEY?.trim();
  const from = env.EMAIL_FROM?.trim();
  if (!apiKey || !from) return false;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [payload.to],
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Email provider error (${res.status}): ${errText}`);
  }

  return true;
}

export async function sendBookingNotificationEmails(
  env: AppEnv,
  appointment: SerializedAppointment
): Promise<BookingEmailResult> {
  if (!isEmailNotificationConfigured(env)) {
    return {
      configured: false,
      customerSent: false,
      adminSent: false,
    };
  }

  let customerSent = false;
  let adminSent = false;
  const errors: string[] = [];

  if (appointment.email) {
    try {
      customerSent = await sendViaResend(
        env,
        buildCustomerConfirmationEmail(appointment)
      );
    } catch (error) {
      errors.push(
        error instanceof Error ? error.message : "Customer email failed"
      );
    }
  }

  const adminRecipient =
    env.ADMIN_NOTIFICATION_EMAIL?.trim() || env.ADMIN_EMAIL?.trim();

  if (adminRecipient) {
    try {
      adminSent = await sendViaResend(
        env,
        buildAdminNotificationEmail(appointment, adminRecipient)
      );
    } catch (error) {
      errors.push(
        error instanceof Error ? error.message : "Admin email failed"
      );
    }
  }

  return {
    configured: true,
    customerSent,
    adminSent,
    ...(errors.length > 0 ? { error: errors.join("; ") } : {}),
  };
}
