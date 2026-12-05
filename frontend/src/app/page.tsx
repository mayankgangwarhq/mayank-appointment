import Link from "next/link";
import {
  CalendarCheck,
  Clock,
  Lock,
  ShieldCheck,
  Video,
} from "lucide-react";
import { BookingForm } from "@/components/BookingForm";
import { BookingStatusLookup } from "@/components/BookingStatusLookup";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { SITE_NAME } from "@/lib/constants";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Top Bar */}
      <header className="border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#059669] text-sm font-bold text-white shadow-xs">
              MG
            </div>
            <div>
              <span className="block text-sm font-bold tracking-tight text-[#0F172A]">
                {SITE_NAME}
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                Personal Appointment Portal
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <WhatsAppButton
              label="WhatsApp"
              message="Hi Mayank, I would like to schedule a personal meeting."
              className="hidden sm:inline-flex"
            />
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-[#0F172A]"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Admin</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Host Profile & Booking Guide */}
          <aside className="lg:col-span-5 lg:sticky lg:top-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50/70 px-3 py-1 text-xs font-semibold text-[#059669]">
              <span className="h-2 w-2 rounded-full bg-[#059669]" />
              <span>Open for Meeting Requests</span>
            </div>

            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl">
              {SITE_NAME}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              Request a dedicated 1-on-1 personal, business, startup, or
              collaboration meeting. Share your preferred date, time, and agenda
              to receive a unique Booking ID.
            </p>

            {/* Key Highlights */}
            <div className="mt-7 space-y-3.5">
              <div className="flex items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#059669]">
                  <CalendarCheck className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#0F172A]">
                    Reviewed Before Confirmation
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                    Every submission starts in PENDING status. Mayank confirms
                    availability personally via WhatsApp or email.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0F172A]">
                  <Video className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#0F172A]">
                    Online & Offline Meetings
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                    Choose between a virtual video call or an in-person meetup
                    based on your preference and schedule.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0F172A]">
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#0F172A]">
                    Time Zone: IST (UTC +05:30)
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                    Preferred times are recorded in Indian Standard Time. Leave
                    date or time blank if your schedule is flexible.
                  </p>
                </div>
              </div>
            </div>

            {/* Direct WhatsApp Contact Box */}
            <div className="mt-7 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <ShieldCheck className="h-4 w-4 text-[#059669]" />
                <span>Direct WhatsApp Contact</span>
              </div>
              <p className="mt-2 text-sm text-slate-600">
                Need to send a quick message directly on WhatsApp Business?
              </p>
              <div className="mt-4">
                <WhatsAppButton
                  label="Message Mayank on WhatsApp"
                  message="Hi Mayank, I am reaching out from the Meet Mayank Gangwar booking page."
                  variant="outline"
                  className="w-full"
                />
              </div>
            </div>

            <BookingStatusLookup />
          </aside>

          {/* Right Column: Booking Form */}
          <section className="lg:col-span-7">
            <BookingForm />
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 bg-white/60 py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p>
            © {new Date().getFullYear()} {SITE_NAME}. Personal Appointment
            Booking System.
          </p>
          <Link
            href="/admin/login"
            className="font-medium text-slate-500 transition hover:text-[#059669]"
          >
            Admin Dashboard
          </Link>
        </div>
      </footer>
    </div>
  );
}
