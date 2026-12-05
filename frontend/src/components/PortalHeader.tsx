"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Lock, Menu, MessageCircle, Search, X } from "lucide-react";
import { SITE_NAME } from "@/lib/constants";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

const NAV_ITEMS = [
  { href: "/#process", label: "Process" },
  { href: "/#types", label: "Meeting Types" },
  { href: "/#book", label: "Book" },
  { href: "/status", label: "Check Status" },
  { href: "/#faq", label: "FAQ" },
] as const;

export function PortalHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const whatsappUrl = buildWhatsAppUrl(
    "Hi Mayank, I would like to schedule a personal meeting."
  );

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    }
    if (mobileMenuOpen) {
      window.addEventListener("keydown", handleKeyDown);
      return () => window.removeEventListener("keydown", handleKeyDown);
    }
  }, [mobileMenuOpen]);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand Monogram */}
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className="group flex min-w-0 items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F766E] text-sm font-extrabold tracking-tight text-white shadow-xs transition group-hover:bg-[#0D5E57]">
            MG
          </div>
          <div className="min-w-0">
            <span className="block truncate text-sm font-bold tracking-tight text-[#0F172A] sm:text-[15px]">
              {SITE_NAME}
            </span>
            <span className="block truncate text-[11px] font-medium text-[#64748B]">
              Personal Appointment Portal
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100/80 hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#0F766E]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Desktop CTAs */}
        <div className="hidden items-center gap-2 md:flex">
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50/70 px-3.5 py-2 text-xs font-semibold text-[#0F766E] transition hover:border-teal-300 hover:bg-teal-100/70 focus-visible:outline-2 focus-visible:outline-[#0F766E]"
            >
              <MessageCircle className="h-3.5 w-3.5 shrink-0" />
              <span>WhatsApp</span>
            </a>
          )}
          <Link
            href="/admin/login"
            rel="nofollow"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#0F766E]"
          >
            <Lock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span>Admin Login</span>
          </Link>
        </div>

        {/* Mobile Actions (< md) */}
        <div className="flex shrink-0 items-center gap-1.5 md:hidden">
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Contact on WhatsApp"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-teal-200 bg-teal-50/70 text-[#0F766E] transition hover:bg-teal-100"
            >
              <MessageCircle className="h-4 w-4" />
            </a>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-portal-nav"
            aria-label={mobileMenuOpen ? "Close menu" : "Open navigation menu"}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0F172A] transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[#0F766E]"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          id="mobile-portal-nav"
          aria-label="Mobile navigation"
          className="animate-fade-up border-t border-slate-200/80 bg-white px-4 pb-5 pt-3 shadow-lg md:hidden"
        >
          <div className="space-y-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50"
              >
                <span>{item.label}</span>
                {item.href === "/status" && (
                  <Search className="h-4 w-4 text-[#0F766E]" />
                )}
              </Link>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-100 pt-4">
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0D5E57]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Message on WhatsApp</span>
              </a>
            )}
            <Link
              href="/admin/login"
              rel="nofollow"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50"
            >
              <Lock className="h-4 w-4 text-slate-500" />
              <span>Admin Login</span>
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
