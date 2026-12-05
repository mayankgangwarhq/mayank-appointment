"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Globe,
  Loader2,
  MapPin,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { LiveCameraCapture } from "@/components/LiveCameraCapture";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import {
  formatTimeDisplay,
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

  const todayIso = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }, []);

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
        "Please enter a valid WhatsApp number with country code.";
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
        booking = (await createAppointment(form as unknown as Record<string, unknown>)) as BookingResponse;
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
        ? `Preferred Time: ${formatTimeDisplay(confirmedBooking.preferredTime)}`
        : null,
      `Mode: ${confirmedBooking.meetingMode}`,
    ]
      .filter(Boolean)
      .join("\n");

    return (
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_12px_40px_-12px_rgba(15,23,42,0.08)] sm:p-8">
        <div className="flex flex-col items-start gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-[#059669] ring-1 ring-emerald-200/80">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold tracking-wide text-amber-700 ring-1 ring-amber-200/80">
                STATUS: {confirmedBooking.status}
              </span>
              <h2 className="mt-1.5 text-xl font-bold tracking-tight text-[#0F172A]">
                Meeting Request Received
              </h2>
            </div>
          </div>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-slate-600">
          Thank you,{" "}
          <span className="font-semibold text-[#0F172A]">
            {confirmedBooking.fullName}
          </span>
          . Your request has been saved and queued for review. Meetings are{" "}
          <span className="font-medium text-[#0F172A]">
            manually reviewed before confirmation
          </span>
          —Mayank will reach out on WhatsApp or email once confirmed.
        </p>

        <div className="mt-6 rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800/80">
                Unique Booking ID
              </p>
              <p className="mt-0.5 font-mono text-lg font-bold tracking-tight text-[#0F172A]">
                {confirmedBooking.bookingId}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyBookingId}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#059669] shadow-2xs transition hover:bg-emerald-50"
            >
              {copiedId ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy ID</span>
                </>
              )}
            </button>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-slate-500">Purpose</dt>
            <dd className="mt-0.5 font-semibold text-[#0F172A]">
              {confirmedBooking.meetingPurpose}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Meeting Mode</dt>
            <dd className="mt-0.5 font-semibold text-[#0F172A]">
              {confirmedBooking.meetingMode}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Preferred Date
            </dt>
            <dd className="mt-0.5 font-semibold text-[#0F172A]">
              {confirmedBooking.preferredDate || "Flexible / To be decided"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Preferred Time
            </dt>
            <dd className="mt-0.5 font-semibold text-[#0F172A]">
              {confirmedBooking.preferredTime
                ? `${formatTimeDisplay(confirmedBooking.preferredTime)} (IST)`
                : "Flexible / To be decided"}
            </dd>
          </div>
        </dl>

        {confirmedBooking.hasPhoto && (
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-[#059669]">
            <Camera className="h-3.5 w-3.5" />
            <span>Live photo securely attached to your booking record.</span>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <WhatsAppButton
            message={whatsappFollowUpMessage}
            label="Send Booking ID on WhatsApp"
            variant="primary"
            className="w-full sm:w-auto"
          />
          <button
            type="button"
            onClick={() => setConfirmedBooking(null)}
            className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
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
      className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_12px_40px_-12px_rgba(15,23,42,0.08)] sm:p-8"
    >
      <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#0F172A]">
            Request an Appointment
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Fill in your details below. Fields marked with{" "}
            <span className="font-semibold text-[#059669]">*</span> are
            required.
          </p>
        </div>
        <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#059669] ring-1 ring-emerald-200/70 sm:inline-flex">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Manual Review</span>
        </span>
      </div>

      {formError && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {formError}
        </div>
      )}

      <div className="space-y-5">
        {/* Name & WhatsApp */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="fullName"
              className="block text-sm font-semibold text-[#0F172A]"
            >
              Full Name <span className="text-[#059669]">*</span>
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
              className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 transition focus:outline-none focus:ring-2 ${
                fieldErrors.fullName
                  ? "border-red-300 focus:border-red-500 focus:ring-red-200"
                  : "border-slate-200 focus:border-[#059669] focus:ring-[#059669]/20"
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
              WhatsApp Number <span className="text-[#059669]">*</span>
            </label>
            <input
              id="whatsappNumber"
              name="whatsappNumber"
              type="tel"
              required
              autoComplete="tel"
              value={form.whatsappNumber}
              onChange={(e) => updateField("whatsappNumber", e.target.value)}
              placeholder="Include country code (e.g. +91...)"
              className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 transition focus:outline-none focus:ring-2 ${
                fieldErrors.whatsappNumber
                  ? "border-red-300 focus:border-red-500 focus:ring-red-200"
                  : "border-slate-200 focus:border-[#059669] focus:ring-[#059669]/20"
              }`}
            />
            {fieldErrors.whatsappNumber && (
              <p className="mt-1.5 text-xs font-medium text-red-600">
                {fieldErrors.whatsappNumber}
              </p>
            )}
          </div>
        </div>

        {/* Email & Company */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-semibold text-[#0F172A]"
            >
              Email Address{" "}
              <span className="text-xs font-normal text-slate-400">
                (optional)
              </span>
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
              placeholder="you@company.com"
              className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 transition focus:outline-none focus:ring-2 ${
                fieldErrors.email
                  ? "border-red-300 focus:border-red-500 focus:ring-red-200"
                  : "border-slate-200 focus:border-[#059669] focus:ring-[#059669]/20"
              }`}
            />
            {fieldErrors.email && (
              <p className="mt-1.5 text-xs font-medium text-red-600">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="company"
              className="block text-sm font-semibold text-[#0F172A]"
            >
              Company / Organization{" "}
              <span className="text-xs font-normal text-slate-400">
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
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
            />
          </div>
        </div>

        {/* Meeting Purpose & Meeting Mode */}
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
                updateField("meetingPurpose", e.target.value as MeetingPurpose)
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-[#0F172A] transition focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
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
            <div className="mt-1.5 grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-1">
              {MEETING_MODES.map((mode) => {
                const active = form.meetingMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateField("meetingMode", mode)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition ${
                      active
                        ? "bg-white text-[#059669] shadow-xs ring-1 ring-slate-200/80"
                        : "text-slate-600 hover:text-[#0F172A]"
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

        {/* Preferred Date & Time */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="preferredDate"
              className="flex items-center gap-1.5 text-sm font-semibold text-[#0F172A]"
            >
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              <span>Preferred Date</span>
            </label>
            <input
              id="preferredDate"
              name="preferredDate"
              type="date"
              min={todayIso}
              value={form.preferredDate}
              onChange={(e) => updateField("preferredDate", e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] transition focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
            />
          </div>

          <div>
            <label
              htmlFor="preferredTime"
              className="flex items-center gap-1.5 text-sm font-semibold text-[#0F172A]"
            >
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              <span>Preferred Time (IST)</span>
            </label>
            <select
              id="preferredTime"
              name="preferredTime"
              value={form.preferredTime}
              onChange={(e) => updateField("preferredTime", e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] transition focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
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

        {/* Meeting Agenda */}
        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="meetingAgenda"
              className="block text-sm font-semibold text-[#0F172A]"
            >
              Meeting Agenda{" "}
              <span className="text-xs font-normal text-slate-400">
                (optional)
              </span>
            </label>
            <span className="text-xs text-slate-400">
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
            placeholder="Briefly describe what you would like to discuss..."
            className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
          />
        </div>

        {/* Optional Live Camera / Photo Capture (Controlled by Admin Setting) */}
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

        {/* Submit */}
        <div className="pt-1">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#059669] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#047857] focus:outline-none focus:ring-2 focus:ring-[#059669]/40 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Submitting Request...</span>
              </>
            ) : (
              <>
                <UserCheck className="h-4 w-4" />
                <span>Submit Meeting Request</span>
              </>
            )}
          </button>
          <p className="mt-2.5 text-center text-xs text-slate-500">
            All requests start in <span className="font-semibold">PENDING</span>{" "}
            status and are reviewed personally before confirmation.
          </p>
        </div>
      </div>
    </form>
  );
}
