"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { BookingStatusLookup } from "@/components/BookingStatusLookup";
import { PortalFooter } from "@/components/PortalFooter";
import { PortalHeader } from "@/components/PortalHeader";
import { WhatsAppButton } from "@/components/WhatsAppButton";

function StatusLookupWithParams() {
  const searchParams = useSearchParams();
  const initialId = searchParams.get("id") ?? "";
  return <BookingStatusLookup initialBookingId={initialId} />;
}

export default function BookingStatusPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      <PortalHeader />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-14 lg:px-8">
        <Link
          href="/"
          className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#64748B] transition hover:text-[#0F172A] sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Appointment Portal</span>
        </Link>

        <div className="mt-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50/80 px-3 py-1 text-xs font-semibold text-[#0F766E]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Privacy-Safe Public Lookup</span>
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
            Check Booking Status
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
            Verify whether your meeting request is PENDING, CONFIRMED, DECLINED,
            or CANCELLED using your Booking ID.
          </p>
        </div>

        <div className="mt-6">
          <Suspense
            fallback={
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-[#64748B]">
                Loading status lookup...
              </div>
            }
          >
            <StatusLookupWithParams />
          </Suspense>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-[#0F172A]">
              Need a quick follow-up with Mayank?
            </p>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Share your Booking ID directly via WhatsApp Business.
            </p>
          </div>
          <WhatsAppButton
            label="Message on WhatsApp"
            message="Hi Mayank, I am following up on my appointment request."
            className="w-full sm:w-auto"
          />
        </div>
      </main>

      <PortalFooter />
    </div>
  );
}
