import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { PortalFooter } from "@/components/PortalFooter";
import { PortalHeader } from "@/components/PortalHeader";
import { StatusPageClient } from "@/components/StatusPageClient";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import {
  buildStatusJsonLd,
  SEO_DEFAULTS,
  serializeJsonLd,
  SITE_URL,
} from "@/lib/seo";

const STATUS_DESCRIPTION =
  "Track the live review status of your appointment request with Mayank Gangwar (PENDING, CONFIRMED, DECLINED, or CANCELLED) using your unique Booking ID.";

export const metadata: Metadata = {
  title: "Check Booking Status",
  description: STATUS_DESCRIPTION,
  alternates: {
    canonical: `${SITE_URL}/status`,
  },
  openGraph: {
    type: "website",
    locale: SEO_DEFAULTS.locale,
    siteName: SEO_DEFAULTS.siteName,
    title: "Check Booking Status | Meet Mayank Gangwar",
    description: STATUS_DESCRIPTION,
    url: `${SITE_URL}/status`,
    images: [
      {
        url: SEO_DEFAULTS.ogImagePath,
        width: 1200,
        height: 630,
        alt: SEO_DEFAULTS.ogImageAlt,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Check Booking Status | Meet Mayank Gangwar",
    description: STATUS_DESCRIPTION,
    images: [SEO_DEFAULTS.ogImagePath],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function BookingStatusPage() {
  const jsonLd = buildStatusJsonLd();

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      <PortalHeader />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-14 lg:px-8">
        <nav aria-label="Breadcrumb">
          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#64748B] transition hover:text-[#0F172A] sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Appointment Portal</span>
          </Link>
        </nav>

        <div className="mt-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50/80 px-3 py-1 text-xs font-semibold text-[#0F766E]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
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

        <section
          aria-labelledby="status-lookup-heading"
          className="mt-6"
        >
          <StatusPageClient />
        </section>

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
