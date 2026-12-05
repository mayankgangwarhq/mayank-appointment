const DEFAULT_WHATSAPP_NUMBER = "+919105539049";

export function getConfiguredWhatsAppDigits(): string | null {
  const raw =
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim() || DEFAULT_WHATSAPP_NUMBER;
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 7 ? digits : null;
}

export function buildWhatsAppUrl(prefilledMessage?: string): string | null {
  const digits = getConfiguredWhatsAppDigits();
  if (!digits) return null;

  const base = `https://wa.me/${digits}`;
  if (!prefilledMessage) return base;

  return `${base}?text=${encodeURIComponent(prefilledMessage)}`;
}
