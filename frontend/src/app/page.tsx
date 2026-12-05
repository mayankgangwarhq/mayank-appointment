import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Globe,
  Handshake,
  Lightbulb,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { BookingForm } from "@/components/BookingForm";
import { BookingStatusLookup } from "@/components/BookingStatusLookup";
import { PortalFaq } from "@/components/PortalFaq";
import { PortalFooter } from "@/components/PortalFooter";
import { PortalHeader } from "@/components/PortalHeader";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { SITE_NAME } from "@/lib/constants";
import {
  buildHomeJsonLd,
  SEO_DEFAULTS,
  serializeJsonLd,
  SITE_URL,
} from "@/lib/seo";

export const metadata: Metadata = {
  title: {
    absolute: SEO_DEFAULTS.title,
  },
  description: SEO_DEFAULTS.description,
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    type: "website",
    locale: SEO_DEFAULTS.locale,
    siteName: SEO_DEFAULTS.siteName,
    title: SEO_DEFAULTS.title,
    description: SEO_DEFAULTS.description,
    url: SITE_URL,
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
    title: SEO_DEFAULTS.title,
    description: SEO_DEFAULTS.description,
    images: [SEO_DEFAULTS.ogImagePath],
  },
  robots: {
    index: true,
    follow: true,
  },
};

const MEETING_TYPE_CARDS = [
  {
    title: "Business Meeting",
    description:
      "Structured commercial discussions, proposals, and strategic updates.",
    icon: Briefcase,
  },
  {
    title: "Startup Discussion",
    description:
      "Product conversations, early-stage architecture, and builder syncs.",
    icon: Lightbulb,
  },
  {
    title: "Collaboration & Partnership",
    description:
      "Joint initiatives, technical collaborations, and mutual opportunities.",
    icon: Handshake,
  },
  {
    title: "Networking & Personal",
    description:
      "Direct 1-on-1 catch-ups, introductions, and focused personal meetings.",
    icon: Users,
  },
] as const;

const PROCESS_STEPS = [
  {
    step: "01",
    title: "Share Details & Agenda",
    description:
      "Fill out your contact info, choose Online or Offline mode, and optionally pick an IST date/time slot.",
  },
  {
    step: "02",
    title: "Receive Unique Booking ID",
    description:
      "Your submission is saved immediately with a unique MG-YYYYMMDD-XXXXXX reference in PENDING status.",
  },
  {
    step: "03",
    title: "Personal Review & Confirmation",
    description:
      "Mayank reviews every request directly and confirms availability via WhatsApp or email.",
  },
] as const;

export default function HomePage() {
  const homeJsonLd = buildHomeJsonLd();

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(homeJsonLd) }}
      />

      <PortalHeader />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section
          aria-labelledby="hero-heading"
          className="border-b border-slate-200/80 bg-white"
        >
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-teal-200/90 bg-teal-50/70 px-3 py-1 text-xs font-semibold text-[#0F766E]">
                  <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                  <span>Open for 1-on-1 Meeting Requests</span>
                </div>

                <h1
                  id="hero-heading"
                  className="mt-4 text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl lg:text-5xl lg:leading-[1.12]"
                >
                  Let&apos;s Connect. Let&apos;s Build Something Meaningful.
                </h1>

                <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#64748B] sm:text-lg">
                  Book a dedicated personal, business, startup, or collaboration
                  meeting with{" "}
                  <span className="font-semibold text-[#0F172A]">
                    {SITE_NAME}
                  </span>
                  . Choose an online video call or an in-person meetup and track
                  your confirmation anytime with a unique Booking ID.
                </p>

                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <a
                    href="#book"
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0D5E57] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] sm:w-auto"
                  >
                    <span>Request a Meeting</span>
                    <ArrowRight className="h-4 w-4" />
                  </a>

                  <WhatsAppButton
                    label="Message on WhatsApp"
                    message="Hi Mayank, I would like to schedule a meeting."
                    variant="outline"
                    className="min-h-[48px] w-full sm:w-auto"
                  />
                </div>
              </div>

              {/* Cal.com-inspired Portal Summary Card */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-slate-200/90 bg-[#F8FAFC] p-5 shadow-[0_14px_40px_-14px_rgba(15,23,42,0.08)] sm:p-6">
                  <div className="flex items-center justify-between border-b border-slate-200/80 pb-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F766E] text-xs font-extrabold text-white">
                        MG
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#0F172A]">
                          {SITE_NAME}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          Direct Scheduling Portal
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-[#0F766E] ring-1 ring-emerald-200">
                      IST Time
                    </span>
                  </div>

                  <div className="mt-4 space-y-3 text-xs sm:text-sm">
                    <div className="flex items-start gap-3 rounded-xl border border-slate-200/70 bg-white p-3.5">
                      <Globe className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                      <div>
                        <p className="font-semibold text-[#0F172A]">
                          Online &amp; Offline Options
                        </p>
                        <p className="mt-0.5 text-xs text-[#64748B]">
                          Virtual video sessions or in-person meetups
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 rounded-xl border border-slate-200/70 bg-white p-3.5">
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                      <div>
                        <p className="font-semibold text-[#0F172A]">
                          Indian Standard Time (UTC +05:30)
                        </p>
                        <p className="mt-0.5 text-xs text-[#64748B]">
                          Leave date or time flexible if your schedule is open
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 rounded-xl border border-slate-200/70 bg-white p-3.5">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                      <div>
                        <p className="font-semibold text-[#0F172A]">
                          Personal Review Workflow
                        </p>
                        <p className="mt-0.5 text-xs text-[#64748B]">
                          Every booking starts in PENDING status until reviewed
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3.5 text-xs">
                    <span className="text-[#64748B]">
                      Already have a Booking ID?
                    </span>
                    <Link
                      href="/status"
                      className="inline-flex min-h-[36px] items-center gap-1 font-semibold text-[#0F766E] hover:underline"
                    >
                      <Search className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Track Booking Status</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* HOW BOOKING WORKS */}
        <section
          id="process"
          aria-labelledby="process-heading"
          className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              Simple Process
            </p>
            <h2
              id="process-heading"
              className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl"
            >
              How Appointment Booking Works
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B] sm:text-base">
              Built for clear communication without back-and-forth guesswork.
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">
            {PROCESS_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs transition hover:border-teal-200/90 sm:p-6"
              >
                <span className="inline-flex h-8 items-center rounded-lg bg-teal-50 px-2.5 font-mono text-xs font-bold text-[#0F766E]">
                  STEP {item.step}
                </span>
                <h3 className="mt-4 text-base font-bold text-[#0F172A]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* MEETING TYPES + ONLINE / OFFLINE */}
        <section
          id="types"
          aria-labelledby="types-heading"
          className="border-y border-slate-200/80 bg-white py-12 lg:py-16 scroll-mt-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                Focused Formats
              </p>
              <h2
                id="types-heading"
                className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl"
              >
                Meeting Types &amp; Formats
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#64748B] sm:text-base">
                Select the category and meeting mode that best fits your
                conversation.
              </p>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {MEETING_TYPE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.title}
                    className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-5 transition hover:border-teal-200 hover:bg-white"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#0F766E] shadow-2xs ring-1 ring-slate-200/80">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-sm font-bold text-[#0F172A] sm:text-base">
                      {card.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#64748B] sm:text-sm">
                      {card.description}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Online vs Offline Comparison */}
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="flex items-start gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-[#0F766E]">
                  <Globe className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A] sm:text-base">
                    Online Virtual Meeting
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B] sm:text-sm">
                    Ideal for remote introductions, startup pitches, product
                    walkthroughs, and client syncs. Meeting link details are
                    shared after confirmation.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0F172A]">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A] sm:text-base">
                    Offline In-Person Meetup
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B] sm:text-sm">
                    Preferred for detailed face-to-face business or partnership
                    discussions. Venue and exact timing are finalized upon
                    confirmation.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* BOOKING WORKSPACE SECTION */}
        <section
          id="book"
          aria-labelledby="booking-form-heading"
          className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
        >
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Sidebar Tips + Quick Lookup Jump */}
            <aside className="space-y-4 lg:col-span-4 lg:sticky lg:top-24">
              <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                  <CalendarCheck className="h-4 w-4" />
                  <span>Before You Submit</span>
                </span>
                <ul className="mt-4 space-y-3 text-xs leading-relaxed text-[#64748B] sm:text-sm">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                    <span>
                      Provide an active WhatsApp number with country code for
                      confirmation updates.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                    <span>
                      Every request receives a unique Booking ID in{" "}
                      <strong className="font-semibold text-[#0F172A]">
                        PENDING
                      </strong>{" "}
                      status.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                    <span>
                      Live photo capture is optional and never prevents normal
                      booking if skipped.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
                <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                  Need Direct Contact?
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                  Message Mayank directly on WhatsApp Business for quick
                  scheduling questions.
                </p>
                <div className="mt-3.5">
                  <WhatsAppButton
                    label="Chat on WhatsApp"
                    message="Hi Mayank, I am reaching out from the Meet Mayank Gangwar booking page."
                    variant="outline"
                    className="w-full"
                  />
                </div>
              </div>
            </aside>

            {/* Redesigned Multi-Section Form */}
            <div className="lg:col-span-8">
              <BookingForm />
            </div>
          </div>
        </section>

        {/* BOOKING STATUS LOOKUP SECTION */}
        <section
          id="status"
          aria-labelledby="status-lookup-heading"
          className="border-t border-slate-200/80 bg-white py-12 lg:py-16 scroll-mt-20"
        >
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <BookingStatusLookup
              headingLevel="h2"
              headingId="status-lookup-heading"
            />
            <p className="mt-3 text-center text-xs text-[#64748B]">
              Prefer a dedicated link?{" "}
              <Link
                href="/status"
                className="font-semibold text-[#0F766E] hover:underline"
              >
                Open the Booking Status Page →
              </Link>
            </p>
          </div>
        </section>

        {/* FAQ SECTION */}
        <section
          id="faq"
          aria-labelledby="faq-heading"
          className="mx-auto max-w-3xl scroll-mt-20 px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
        >
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              Questions &amp; Answers
            </p>
            <h2
              id="faq-heading"
              className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl"
            >
              Frequently Asked Questions
            </h2>
          </div>

          <div className="mt-7">
            <PortalFaq />
          </div>
        </section>
      </main>

      <PortalFooter />
    </div>
  );
}
