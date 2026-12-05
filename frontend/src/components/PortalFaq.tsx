"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQ_ITEMS = [
  {
    q: "Are appointments confirmed automatically right after submitting?",
    a: "No. Every appointment starts in PENDING status and is manually reviewed by Mayank to verify availability before changing to CONFIRMED, DECLINED, or CANCELLED.",
  },
  {
    q: "Can I submit a request if my schedule is flexible?",
    a: "Yes. Preferred Date and Preferred Time (IST) are optional. If your timing is open, leave either field blank and share your general availability inside the Meeting Agenda.",
  },
  {
    q: "How do I track my appointment status?",
    a: "Copy your unique Booking ID (format MG-YYYYMMDD-XXXXXX) shown after submission and enter it in the Booking Status Lookup on this page or at /status.",
  },
  {
    q: "Is the live camera photo mandatory?",
    a: "No, it is completely optional. When live photo capture is enabled by the administrator, you may optionally take a photo with explicit consent. Your booking works normally without a photo.",
  },
  {
    q: "What happens for Online vs Offline meetings?",
    a: "For Online meetings, virtual call details are coordinated after confirmation. For Offline meetings, exact venue and time details are confirmed directly via WhatsApp or email.",
  },
] as const;

export function PortalFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="divide-y divide-slate-200/80 rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.q}>
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="flex min-h-[52px] w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50/70 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#0F766E] sm:px-6"
            >
              <span>{item.q}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-150 ${
                  isOpen ? "rotate-180 text-[#0F766E]" : ""
                }`}
              />
            </button>
            {isOpen && (
              <div className="px-5 pb-4 text-sm leading-relaxed text-[#64748B] sm:px-6">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
