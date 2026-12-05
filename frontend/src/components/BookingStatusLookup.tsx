"use client";

import { useEffect, useState } from "react";
import {
  Ban,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  Loader2,
  MapPin,
  Search,
  X,
  XCircle,
} from "lucide-react";
import {
  BookingStatus,
  formatTimeDisplay,
  MeetingMode,
  MeetingPurpose,
} from "@/lib/constants";
import { ApiError, lookupBookingStatus } from "@/services/api";

interface LookupResult {
  bookingId: string;
  status: BookingStatus;
  meetingPurpose: MeetingPurpose;
  meetingMode: MeetingMode;
  preferredDate: string;
  preferredTime: string;
  createdAt: string;
  updatedAt: string;
}

const STATUS_META: Record<
  BookingStatus,
  {
    badge: string;
    panel: string;
    note: string;
    label: string;
  }
> = {
  PENDING: {
    badge: "bg-amber-50 text-amber-800 ring-amber-200/90",
    panel: "border-amber-200/70 bg-amber-50/50",
    note: "Your request is queued and awaiting personal review by Mayank.",
    label: "Pending Review",
  },
  CONFIRMED: {
    badge: "bg-emerald-50 text-[#0F766E] ring-emerald-200/90",
    panel: "border-emerald-200/80 bg-emerald-50/50",
    note: "Your appointment is confirmed. Reach out on WhatsApp if you need any updates.",
    label: "Confirmed",
  },
  DECLINED: {
    badge: "bg-rose-50 text-rose-700 ring-rose-200/90",
    panel: "border-rose-200/70 bg-rose-50/40",
    note: "This requested slot could not be accommodated. Feel free to submit a new request.",
    label: "Declined",
  },
  CANCELLED: {
    badge: "bg-slate-100 text-slate-700 ring-slate-300/90",
    panel: "border-slate-200 bg-slate-50",
    note: "This appointment has been marked cancelled.",
    label: "Cancelled",
  },
};

function StatusIcon({ status }: { status: BookingStatus }) {
  switch (status) {
    case "CONFIRMED":
      return <CheckCircle2 className="h-4 w-4 text-[#10B981]" />;
    case "DECLINED":
      return <XCircle className="h-4 w-4 text-rose-600" />;
    case "CANCELLED":
      return <Ban className="h-4 w-4 text-slate-500" />;
    default:
      return <Clock className="h-4 w-4 text-amber-600" />;
  }
}

interface BookingStatusLookupProps {
  initialBookingId?: string;
  compact?: boolean;
  headingLevel?: "h2" | "h3";
  headingId?: string;
}

export function BookingStatusLookup({
  initialBookingId = "",
  compact = false,
  headingLevel = "h2",
  headingId = "status-lookup-heading",
}: BookingStatusLookupProps) {
  const [bookingId, setBookingId] = useState(initialBookingId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<LookupResult | null>(null);

  async function runLookup(targetId: string) {
    const trimmed = targetId.trim().toUpperCase();
    if (!trimmed) {
      setError(
        "Please enter your Booking ID in format MG-YYYYMMDD-XXXXXX."
      );
      setResult(null);
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const booking = await lookupBookingStatus(trimmed);
      setResult(booking as LookupResult);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(
          "Unable to reach the server to check status. Please try again shortly."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const clean = initialBookingId.trim().toUpperCase();
    if (clean) {
      setBookingId(clean);
      void runLookup(clean);
    }
  }, [initialBookingId]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runLookup(bookingId);
  }

  function handleClear() {
    setBookingId("");
    setError("");
    setResult(null);
  }

  return (
    <div
      className={`rounded-2xl border border-slate-200/90 bg-white shadow-[0_12px_36px_-14px_rgba(15,23,42,0.06)] ${
        compact ? "p-5" : "p-5 sm:p-7"
      }`}
    >
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
        <Search className="h-4 w-4" aria-hidden="true" />
        <span>Check Booking Status</span>
      </div>
      {headingLevel === "h3" ? (
        <h3
          id={headingId}
          className="mt-2 text-lg font-bold tracking-tight text-[#0F172A]"
        >
          Track Your Appointment Request
        </h3>
      ) : (
        <h2
          id={headingId}
          className="mt-2 text-lg font-bold tracking-tight text-[#0F172A] sm:text-xl"
        >
          Track Your Appointment Request
        </h2>
      )}
      <p className="mt-1 text-sm leading-relaxed text-[#64748B]">
        Enter the unique Booking ID you received after submitting your request.
        Only non-private status and schedule details are shown.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-5 flex flex-col gap-2.5 sm:flex-row"
      >
        <div className="relative flex-1">
          <input
            type="text"
            value={bookingId}
            onChange={(e) => {
              setBookingId(e.target.value);
              if (error) setError("");
            }}
            placeholder="MG-YYYYMMDD-XXXXXX"
            aria-label="Booking ID"
            className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2.5 pl-3.5 pr-10 font-mono text-sm uppercase tracking-wide text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
          />
          {bookingId && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear Booking ID"
              className="absolute inset-y-0 right-1 flex w-9 items-center justify-center text-slate-400 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0D5E57] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Checking...</span>
            </>
          ) : (
            <>
              <Search className="h-4 w-4" />
              <span>Check Status</span>
            </>
          )}
        </button>
      </form>

      {loading && (
        <div
          aria-live="polite"
          className="mt-4 space-y-2.5 rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-4"
        >
          <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
          <div className="h-3 w-full animate-pulse rounded bg-slate-200/80" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-slate-200/80" />
        </div>
      )}

      {error && !loading && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 sm:text-sm"
        >
          {error}
        </div>
      )}

      {result && !loading && (
        <div className="animate-fade-up mt-5 space-y-3">
          <div
            className={`rounded-xl border p-4 ${STATUS_META[result.status].panel}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <StatusIcon status={result.status} />
                <span className="font-mono text-sm font-bold text-[#0F172A]">
                  {result.bookingId}
                </span>
              </div>
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ring-1 ${
                  STATUS_META[result.status].badge
                }`}
              >
                {result.status} — {STATUS_META[result.status].label}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
              {STATUS_META[result.status].note}
            </p>
          </div>

          <dl className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-4 text-xs sm:grid-cols-2 sm:text-sm">
            <div>
              <dt className="text-xs font-medium text-[#64748B]">Purpose</dt>
              <dd className="mt-0.5 font-semibold text-[#0F172A]">
                {result.meetingPurpose}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#64748B]">
                Meeting Mode
              </dt>
              <dd className="mt-0.5 inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
                {result.meetingMode === "Online" ? (
                  <Globe className="h-3.5 w-3.5 text-[#0F766E]" />
                ) : (
                  <MapPin className="h-3.5 w-3.5 text-[#0F766E]" />
                )}
                <span>{result.meetingMode}</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#64748B]">
                Preferred Date
              </dt>
              <dd className="mt-0.5 inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                <span>{result.preferredDate || "Flexible / To be decided"}</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#64748B]">
                Preferred Time (IST)
              </dt>
              <dd className="mt-0.5 inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                <span>
                  {result.preferredTime
                    ? `${formatTimeDisplay(result.preferredTime)} IST`
                    : "Flexible / To be decided"}
                </span>
              </dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
}
