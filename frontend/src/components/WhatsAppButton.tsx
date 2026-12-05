"use client";

import { MessageCircle } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

interface WhatsAppButtonProps {
  message?: string;
  label?: string;
  variant?: "primary" | "outline";
  className?: string;
}

export function WhatsAppButton({
  message,
  label = "Chat on WhatsApp",
  variant = "outline",
  className = "",
}: WhatsAppButtonProps) {
  const url = buildWhatsAppUrl(message);

  if (!url) {
    return (
      <div
        className={`inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-400 ${className}`}
        title="Set NEXT_PUBLIC_WHATSAPP_NUMBER in environment variables to enable direct WhatsApp chat"
      >
        <MessageCircle className="h-4 w-4 shrink-0" />
        <span>WhatsApp Not Configured</span>
      </div>
    );
  }

  const baseClasses =
    "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#059669]/40 focus:ring-offset-2";

  const variantClasses =
    variant === "primary"
      ? "bg-[#059669] text-white shadow-sm hover:bg-[#047857]"
      : "border border-emerald-200 bg-emerald-50/70 text-[#059669] hover:border-emerald-300 hover:bg-emerald-50";

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`${baseClasses} ${variantClasses} ${className}`}
    >
      <MessageCircle className="h-4 w-4 shrink-0" />
      <span>{label}</span>
    </a>
  );
}
