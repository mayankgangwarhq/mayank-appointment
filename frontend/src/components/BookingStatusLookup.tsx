"use client";

import { useState } from "react";
import { Calendar, Clock, Loader2, Search } from "lucide-react";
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

const STATUS_BADGE_CLASS: Record<BookingStatus, string> = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200/80",
  CONFIRMED: "bg-emerald-50 text-[#059669] ring-emerald-200/80",
  DECLINED: "bg-rose-50 text-rose-700 ring-rose-200/80",
  CANCELLED: "bg-slate-100 text-slate-700 ring-slate-300/80",
};

export function BookingStatusLookup() {
  const [bookingId, setBookingId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<LookupResult | null>(null);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = bookingId.trim().toUpperCase();
    if (!trimmed) {
      setError("Please enter your Booking ID.");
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
        setError("Network error while checking status. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
        <Search className="h-4 w-4 text-[#059669]" />
        <span>Check Booking Status</span>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
        Already submitted a request? Enter your Booking ID to check its current
        status.
      </p>

      <form onSubmit={handleLookup} className="mt-3 flex gap-2">
        <input
          type="text"
          value={bookingId}
          onChange={(e) => {
            setBookingId(e.target.value);
            if (error) setError("");
          }}
          placeholder="MG-YYYYMMDD-XXXXXX"
          aria-label="Booking ID"
          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 font-mono text-xs uppercase text-[#0F172A] placeholder:text-slate-400 focus:border-[#059669] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <span>Check</span>
          )}
        </button>
      </form>

      {error && (
        <p
          role="alert"
          className="mt-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
        >
          {error}
        </p>
      )}

      {result && (
        <div className="mt-3 rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-3.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono font-bold text-[#0F172A]">
              {result.bookingId}
            </span>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${
                STATUS_BADGE_CLASS[result.status]
              }`}
            >
              {result.status}
            </span>
          </div>
          <p className="mt-1.5 font-medium text-slate-700">
            {result.meetingPurpose} ({result.meetingMode})
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              <span>{result.preferredDate || "Flexible"}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              <span>
                {result.preferredTime
                  ? `${formatTimeDisplay(result.preferredTime)} IST`
                  : "Flexible"}
              </span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
