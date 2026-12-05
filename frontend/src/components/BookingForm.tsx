"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Globe,
  Loader2,
  MapPin,
  Sparkles,
  User,
  UserCheck,
} from "lucide-react";
import { LiveCameraCapture } from "@/components/LiveCameraCapture";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import {
  formatTimeDisplay,
  getTodayIsoDateIST,
  MEETING_MODES,
  MEETING_PURPOSES,
  MeetingMode,
  MeetingPurpose,
  PREFERRED_TIME_SLOTS,
} from "@/lib/constants";
import {
  ApiError,
  createAppointment,
  fetchPublicCameraSetting,
} from "@/services/api";

interface BookingResponse {
  bookingId: string;
  fullName: string;
  meetingPurpose: MeetingPurpose;
  preferredDate: string;
  preferredTime: string;
  meetingMode: MeetingMode;
  status: "PENDING";
  hasPhoto?: boolean;
  createdAt: string;
}

interface FormState {
  fullName: string;
  whatsappNumber: string;
  email: string;
  company: string;
  meetingPurpose: MeetingPurpose;
  preferredDate: string;
  preferredTime: string;
  meetingMode: MeetingMode;
  meetingAgenda: string;
}

const INITIAL_STATE: FormState = {
  fullName: "",
  whatsappNumber: "",
  email: "",
  company: "",
  meetingPurpose: "Business Meeting",
  preferredDate: "",
  preferredTime: "",
  meetingMode: "Online",
  meetingAgenda: "",
};

interface BookingFormProps {
  initialLiveCameraEnabled?: boolean;
}

export function BookingForm({
  initialLiveCameraEnabled = true,
}: BookingFormProps) {
  const [liveCameraEnabled, setLiveCameraEnabled] = useState(
    initialLiveCameraEnabled
  );
  const [form, setForm] = useState<FormState>(INITIAL_STATE);
  const [capturedPhotoBlob, setCapturedPhotoBlob] = useState<Blob | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoConsent, setPhotoConsent] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] =
    useState<BookingResponse | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchPublicCameraSetting()
      .then((enabled) => {
        if (cancelled) return;
        setLiveCameraEnabled(enabled);
        if (!enabled) {
          setCapturedPhotoBlob(null);
          setPhotoPreviewUrl(null);
          setPhotoConsent(false);
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, []);

  const todayIso = useMemo(() => getTodayIsoDateIST(), []);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (formError) setFormError("");
  }

  function handlePhotoCapture(blob: Blob, previewDataUrl: string) {
    setCapturedPhotoBlob(blob);
    setPhotoPreviewUrl(previewDataUrl);
    setPhotoConsent(false);
    if (fieldErrors.photo) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.photo;
        return next;
      });
    }
  }

  function handlePhotoRemove() {
    setCapturedPhotoBlob(null);
    setPhotoPreviewUrl(null);
    setPhotoConsent(false);
    if (fieldErrors.photo) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.photo;
        return next;
      });
    }
  }

  function validateClient(): boolean {
    const errors: Record<string, string> = {};
    if (form.fullName.trim().length < 2) {
      errors.fullName = "Please enter your full name (at least 2 characters).";
    }
    const digits = form.whatsappNumber.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) {
      errors.whatsappNumber =
        "Please enter a valid WhatsApp number with country code (e.g. +91...).";
    }
    if (
      form.email.trim() !== "" &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      errors.email = "Please enter a valid email address.";
    }
    if (capturedPhotoBlob && !photoConsent) {
      errors.photo =
        "Please check the consent box to attach your captured photo, or remove the photo.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    if (!validateClient()) return;

    setIsSubmitting(true);
    try {
      let booking: BookingResponse;

      if (capturedPhotoBlob && liveCameraEnabled) {
        const body = new FormData();
        body.set("fullName", form.fullName);
        body.set("whatsappNumber", form.whatsappNumber);
        body.set("email", form.email);
        body.set("company", form.company);
        body.set("meetingPurpose", form.meetingPurpose);
        body.set("preferredDate", form.preferredDate);
        body.set("preferredTime", form.preferredTime);
        body.set("meetingMode", form.meetingMode);
        body.set("meetingAgenda", form.meetingAgenda);
        body.set("photoConsent", photoConsent ? "true" : "false");
        body.set("photo", capturedPhotoBlob, "live-photo.jpg");

        booking = (await createAppointment(body)) as BookingResponse;
      } else {
        booking = (await createAppointment(
          form as unknown as Record<string, unknown>
        )) as BookingResponse;
      }

      setConfirmedBooking(booking);
      setForm(INITIAL_STATE);
      handlePhotoRemove();
      setFieldErrors({});
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) {
          setFieldErrors(err.fieldErrors);
        }
        setFormError(err.message);
      } else {
        setFormError(
          "Network error while submitting your booking. Please check your connection and try again."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCopyBookingId() {
    if (!confirmedBooking) return;
    try {
      await navigator.clipboard.writeText(confirmedBooking.bookingId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // Clipboard API unavailable; ignore gracefully
    }
  }

  if (confirmedBooking) {
    const whatsappFollowUpMessage = [
      `Hi Mayank, I just submitted an appointment request.`,
      `Booking ID: ${confirmedBooking.bookingId}`,
      `Name: ${confirmedBooking.fullName}`,
      `Purpose: ${confirmedBooking.meetingPurpose}`,
      confirmedBooking.preferredDate
        ? `Preferred Date: ${confirmedBooking.preferredDate}`
        : null,
      confirmedBooking.preferredTime
        ? `Preferred Time: ${formatTimeDisplay(confirmedBooking.preferredTime)} IST`
        : null,
      `Mode: ${confirmedBooking.meetingMode}`,
    ]
      .filter(Boolean)
      .join("\n");

    return (
      <div className="animate-fade-up rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_16px_44px_-14px_rgba(15,23,42,0.08)] sm:p-8">
        <div className="flex items-start gap-3.5 border-b border-slate-100 pb-6">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-[#0F766E] ring-1 ring-teal-200/80">
            <CheckCircle2 className="h-6 w-6 text-[#10B981]" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold tracking-wide text-amber-800 ring-1 ring-amber-200/80">
              STATUS: {confirmedBooking.status}
            </span>
            <h2 className="mt-1.5 text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl">
              Meeting Request Received
            </h2>
          </div>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-[#64748B]">
          Thank you,{" "}
          <span className="font-semibold text-[#0F172A]">
            {confirmedBooking.fullName}
          </span>
          . Your request is saved and awaiting personal review. Mayank will
          confirm availability via WhatsApp or email.
        </p>

        <div className="mt-6 rounded-2xl border border-teal-200/80 bg-teal-50/50 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
                Your Unique Booking ID
              </p>
              <p className="mt-1 break-all font-mono text-xl font-extrabold tracking-tight text-[#0F172A] sm:text-2xl">
                {confirmedBooking.bookingId}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyBookingId}
              className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border border-teal-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F766E] shadow-2xs transition hover:bg-teal-50 sm:w-auto"
            >
              {copiedId ? (
                <>
                  <Check className="h-4 w-4 text-[#10B981]" />
                  <span>Copied ID</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copy Booking ID</span>
                </>
              )}
            </button>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-1 gap-3.5 rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-[#64748B]">Purpose</dt>
            <dd className="mt-0.5 font-semibold text-[#0F172A]">
              {confirmedBooking.meetingPurpose}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#64748B]">Meeting Mode</dt>
            <dd className="mt-0.5 font-semibold text-[#0F172A]">
              {confirmedBooking.meetingMode}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#64748B]">
              Preferred Date
            </dt>
            <dd className="mt-0.5 font-semibold text-[#0F172A]">
              {confirmedBooking.preferredDate || "Flexible / To be decided"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#64748B]">
              Preferred Time
            </dt>
            <dd className="mt-0.5 font-semibold text-[#0F172A]">
              {confirmedBooking.preferredTime
                ? `${formatTimeDisplay(confirmedBooking.preferredTime)} IST`
                : "Flexible / To be decided"}
            </dd>
          </div>
        </dl>

        {confirmedBooking.hasPhoto && (
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-teal-50 px-3.5 py-2 text-xs font-semibold text-[#0F766E]">
            <Camera className="h-3.5 w-3.5" />
            <span>Live verification photo securely attached.</span>
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:items-center">
          <WhatsAppButton
            message={whatsappFollowUpMessage}
            label="Send Booking ID on WhatsApp"
            variant="primary"
            className="w-full sm:w-auto"
          />
          <Link
            href={`/status?id=${encodeURIComponent(confirmedBooking.bookingId)}`}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50 sm:w-auto"
          >
            <span>Track Status</span>
            <ArrowRight className="h-4 w-4 text-[#0F766E]" />
          </Link>
          <button
            type="button"
            onClick={() => setConfirmedBooking(null)}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#64748B] transition hover:bg-slate-50 hover:text-[#0F172A] sm:w-auto"
          >
            Book Another Meeting
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_16px_48px_-14px_rgba(15,23,42,0.08)] sm:p-8"
    >
      {/* Form Header */}
      <div className="border-b border-slate-100 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
              <Sparkles className="h-3.5 w-3.5 text-[#10B981]" />
              <span>Appointment Request Form</span>
            </span>
            <h2
              id="booking-form-heading"
              className="mt-1 text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl"
            >
              Request a Meeting
            </h2>
          </div>
          <span className="rounded-full border border-slate-200 bg-[#F8FAFC] px-3 py-1 text-[11px] font-semibold text-[#64748B]">
            <span className="text-[#0F766E]">*</span> Required fields
          </span>
        </div>

        {/* 3-Step Visual Legend */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[
            { num: "01", label: "Personal" },
            { num: "02", label: "Schedule" },
            { num: "03", label: "Agenda" },
          ].map((step) => (
            <div
              key={step.num}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-[#F8FAFC] px-2.5 py-2 text-[11px] font-semibold text-[#0F172A] sm:px-3 sm:text-xs"
            >
              <span className="font-mono text-[#0F766E]">{step.num}</span>
              <span className="truncate text-[#64748B]">{step.label}</span>
            </div>
          ))}
        </div>
      </div>

      {formError && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 sm:text-sm"
        >
          {formError}
        </div>
      )}

      <div className="mt-6 space-y-8">
        {/* SECTION 1: Personal Details */}
        <fieldset className="space-y-4">
          <legend className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F766E]">
            <User className="h-3.5 w-3.5" />
            <span>Section 1 · Personal Details</span>
          </legend>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="fullName"
                className="block text-sm font-semibold text-[#0F172A]"
              >
                Full Name <span className="text-[#0F766E]">*</span>
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                required
                autoComplete="name"
                value={form.fullName}
                onChange={(e) => updateField("fullName", e.target.value)}
                placeholder="Your full name"
                className={`mt-1.5 min-h-[46px] w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 transition focus:outline-none focus:ring-2 ${
                  fieldErrors.fullName
                    ? "border-red-300 focus:border-red-500 focus:ring-red-200"
                    : "border-slate-200 focus:border-[#0F766E] focus:ring-[#0F766E]/20"
                }`}
              />
              {fieldErrors.fullName && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {fieldErrors.fullName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="whatsappNumber"
                className="block text-sm font-semibold text-[#0F172A]"
              >
                WhatsApp Number <span className="text-[#0F766E]">*</span>
              </label>
              <input
                id="whatsappNumber"
                name="whatsappNumber"
                type="tel"
                inputMode="tel"
                required
                autoComplete="tel"
                value={form.whatsappNumber}
                onChange={(e) => updateField("whatsappNumber", e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className={`mt-1.5 min-h-[46px] w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 transition focus:outline-none focus:ring-2 ${
                  fieldErrors.whatsappNumber
                    ? "border-red-300 focus:border-red-500 focus:ring-red-200"
                    : "border-slate-200 focus:border-[#0F766E] focus:ring-[#0F766E]/20"
                }`}
              />
              {fieldErrors.whatsappNumber ? (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {fieldErrors.whatsappNumber}
                </p>
              ) : (
                <p className="mt-1 text-[11px] text-[#64748B]">
                  Include country code so Mayank can confirm via WhatsApp.
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-semibold text-[#0F172A]"
            >
              Email Address{" "}
              <span className="text-xs font-normal text-[#64748B]">
                (optional)
              </span>
            </label>
            <input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
              placeholder="you@company.com"
              className={`mt-1.5 min-h-[46px] w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 transition focus:outline-none focus:ring-2 ${
                fieldErrors.email
                  ? "border-red-300 focus:border-red-500 focus:ring-red-200"
                  : "border-slate-200 focus:border-[#0F766E] focus:ring-[#0F766E]/20"
              }`}
            />
            {fieldErrors.email && (
              <p className="mt-1.5 text-xs font-medium text-red-600">
                {fieldErrors.email}
              </p>
            )}
          </div>
        </fieldset>

        {/* SECTION 2: Meeting Details */}
        <fieldset className="space-y-4 border-t border-slate-100 pt-6">
          <legend className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F766E]">
            <Calendar className="h-3.5 w-3.5" />
            <span>Section 2 · Meeting Details</span>
          </legend>

          <div>
            <label
              htmlFor="company"
              className="block text-sm font-semibold text-[#0F172A]"
            >
              Company / Organization{" "}
              <span className="text-xs font-normal text-[#64748B]">
                (optional)
              </span>
            </label>
            <input
              id="company"
              name="company"
              type="text"
              autoComplete="organization"
              value={form.company}
              onChange={(e) => updateField("company", e.target.value)}
              placeholder="Company, startup, or team"
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="meetingPurpose"
                className="block text-sm font-semibold text-[#0F172A]"
              >
                Meeting Purpose
              </label>
              <select
                id="meetingPurpose"
                name="meetingPurpose"
                value={form.meetingPurpose}
                onChange={(e) =>
                  updateField(
                    "meetingPurpose",
                    e.target.value as MeetingPurpose
                  )
                }
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-[#0F172A] transition focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
              >
                {MEETING_PURPOSES.map((purpose) => (
                  <option key={purpose} value={purpose}>
                    {purpose}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-sm font-semibold text-[#0F172A]">
                Meeting Mode
              </span>
              <div className="mt-1.5 grid min-h-[46px] grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-1">
                {MEETING_MODES.map((mode) => {
                  const active = form.meetingMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateField("meetingMode", mode)}
                      className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition ${
                        active
                          ? "bg-white text-[#0F766E] shadow-xs ring-1 ring-teal-200"
                          : "text-[#64748B] hover:text-[#0F172A]"
                      }`}
                    >
                      {mode === "Online" ? (
                        <Globe className="h-3.5 w-3.5" />
                      ) : (
                        <MapPin className="h-3.5 w-3.5" />
                      )}
                      <span>{mode}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="preferredDate"
                className="flex items-center gap-1.5 text-sm font-semibold text-[#0F172A]"
              >
                <Calendar className="h-3.5 w-3.5 text-[#64748B]" />
                <span>Preferred Date</span>
              </label>
              <input
                id="preferredDate"
                name="preferredDate"
                type="date"
                min={todayIso}
                value={form.preferredDate}
                onChange={(e) => updateField("preferredDate", e.target.value)}
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] transition focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
              />
            </div>

            <div>
              <label
                htmlFor="preferredTime"
                className="flex items-center gap-1.5 text-sm font-semibold text-[#0F172A]"
              >
                <Clock className="h-3.5 w-3.5 text-[#64748B]" />
                <span>Preferred Time (IST)</span>
              </label>
              <select
                id="preferredTime"
                name="preferredTime"
                value={form.preferredTime}
                onChange={(e) => updateField("preferredTime", e.target.value)}
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] transition focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
              >
                <option value="">Flexible / Any convenient slot</option>
                {PREFERRED_TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {formatTimeDisplay(slot)} IST
                  </option>
                ))}
              </select>
            </div>
          </div>
        </fieldset>

        {/* SECTION 3: Agenda & Optional Photo */}
        <fieldset className="space-y-4 border-t border-slate-100 pt-6">
          <legend className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F766E]">
            <FileText className="h-3.5 w-3.5" />
            <span>Section 3 · Agenda & Optional Photo</span>
          </legend>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="meetingAgenda"
                className="block text-sm font-semibold text-[#0F172A]"
              >
                Meeting Agenda{" "}
                <span className="text-xs font-normal text-[#64748B]">
                  (optional)
                </span>
              </label>
              <span
                className={`font-mono text-xs font-medium ${
                  form.meetingAgenda.length >= 1400
                    ? "text-amber-700"
                    : "text-[#64748B]"
                }`}
              >
                {form.meetingAgenda.length}/1500
              </span>
            </div>
            <textarea
              id="meetingAgenda"
              name="meetingAgenda"
              rows={4}
              maxLength={1500}
              value={form.meetingAgenda}
              onChange={(e) => updateField("meetingAgenda", e.target.value)}
              placeholder="Briefly share context, goals, or topics you would like to discuss..."
              className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
            />
          </div>

          <LiveCameraCapture
            enabled={liveCameraEnabled}
            previewUrl={photoPreviewUrl}
            consent={photoConsent}
            errorMessage={fieldErrors.photo}
            onCapture={handlePhotoCapture}
            onRemove={handlePhotoRemove}
            onConsentChange={(checked) => {
              setPhotoConsent(checked);
              if (checked && fieldErrors.photo) {
                setFieldErrors((prev) => {
                  const next = { ...prev };
                  delete next.photo;
                  return next;
                });
              }
            }}
          />
        </fieldset>

        {/* Submit */}
        <div className="border-t border-slate-100 pt-5">
          <button
            type="submit"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0D5E57] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Submitting Meeting Request...</span>
              </>
            ) : (
              <>
                <UserCheck className="h-4 w-4" />
                <span>Submit Meeting Request</span>
              </>
            )}
          </button>
          <p className="mt-2.5 text-center text-xs text-[#64748B]">
            Every request starts in{" "}
            <span className="font-semibold text-[#0F172A]">PENDING</span> status
            and is reviewed personally before confirmation.
          </p>
        </div>
      </div>
    </form>
  );
}
