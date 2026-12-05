"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { PORTAL_FAQ_ITEMS } from "@/lib/seo";

export function PortalFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="divide-y divide-slate-200/80 rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
      {PORTAL_FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIndex === idx;
        const buttonId = `faq-question-${idx}`;
        const panelId = `faq-answer-${idx}`;

        return (
          <div key={item.q}>
            <h3 className="m-0">
              <button
                id={buttonId}
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                aria-expanded={isOpen}
                aria-controls={panelId}
                className="flex min-h-[52px] w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50/70 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#0F766E] sm:px-6"
              >
                <span>{item.q}</span>
                <ChevronDown
                  aria-hidden="true"
                  className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-150 ${
                    isOpen ? "rotate-180 text-[#0F766E]" : ""
                  }`}
                />
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!isOpen}
              className="px-5 pb-4 text-sm leading-relaxed text-[#64748B] sm:px-6"
            >
              <p>{item.a}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
