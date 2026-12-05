"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { BookingStatusLookup } from "@/components/BookingStatusLookup";

function StatusLookupWithParams() {
  const searchParams = useSearchParams();
  const initialId = searchParams.get("id") ?? "";
  return (
    <BookingStatusLookup
      initialBookingId={initialId}
      headingLevel="h2"
      headingId="status-lookup-heading"
    />
  );
}

export function StatusPageClient() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-[#64748B]">
          Loading status lookup...
        </div>
      }
    >
      <StatusLookupWithParams />
    </Suspense>
  );
}
