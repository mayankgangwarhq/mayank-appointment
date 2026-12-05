import Link from "next/link";
import { Lock, MessageCircle, Search } from "lucide-react";
import { SITE_NAME } from "@/lib/constants";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export function PortalFooter() {
  const whatsappUrl = buildWhatsAppUrl(
    "Hi Mayank, I am reaching out from your Personal Appointment Portal."
  );

  return (
    <footer className="border-t border-slate-200/90 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Summary */}
          <div className="lg:col-span-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F766E] text-xs font-extrabold text-white">
                MG
              </div>
              <div>
                <p className="text-sm font-bold tracking-tight text-[#0F172A]">
                  {SITE_NAME}
                </p>
                <p className="text-xs text-[#64748B]">
                  Personal Appointment Portal
                </p>
              </div>
            </div>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#64748B]">
              Dedicated 1-on-1 scheduling for personal, business, startup, and
              collaboration conversations. All preferred times are handled in
              Indian Standard Time (IST).
            </p>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Navigation
            </p>
            <ul className="mt-3 grid grid-cols-2 gap-2 text-xs font-medium text-slate-600">
              <li>
                <Link
                  href="/#process"
                  className="inline-flex min-h-[36px] items-center hover:text-[#0F766E]"
                >
                  How Booking Works
                </Link>
              </li>
              <li>
                <Link
                  href="/#types"
                  className="inline-flex min-h-[36px] items-center hover:text-[#0F766E]"
                >
                  Meeting Types
                </Link>
              </li>
              <li>
                <Link
                  href="/#book"
                  className="inline-flex min-h-[36px] items-center hover:text-[#0F766E]"
                >
                  Request a Meeting
                </Link>
              </li>
              <li>
                <Link
                  href="/status"
                  className="inline-flex min-h-[36px] items-center gap-1 hover:text-[#0F766E]"
                >
                  <Search className="h-3 w-3" />
                  <span>Track Status</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/#faq"
                  className="inline-flex min-h-[36px] items-center hover:text-[#0F766E]"
                >
                  FAQ
                </Link>
              </li>
              <li>
                <Link
                  href="/admin/login"
                  rel="nofollow"
                  className="inline-flex min-h-[36px] items-center gap-1 hover:text-[#0F766E]"
                >
                  <Lock className="h-3 w-3" />
                  <span>Admin Portal</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Direct Contact */}
          <div className="lg:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Direct Contact
            </p>
            <p className="mt-3 text-xs leading-relaxed text-[#64748B]">
              Have a quick scheduling note before booking? Connect directly via
              WhatsApp Business.
            </p>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50/60 px-4 py-2 text-xs font-semibold text-[#0F766E] transition hover:border-teal-300 hover:bg-teal-50 sm:w-auto"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp Mayank</span>
              </a>
            )}
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-slate-100 pt-6 text-xs text-[#64748B] sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {SITE_NAME}. Personal Appointment Portal.
          </p>
          <p>Timezone: IST (UTC +05:30)</p>
        </div>
      </div>
    </footer>
  );
}
