/**
 * Generates a readable, collision-resistant unique Booking ID using Web Crypto.
 * Format: MG-YYYYMMDD-XXXXXX (e.g., MG-20261205-A7K9P2)
 */
export function generateBookingId(date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);

  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `MG-${year}${month}${day}-${suffix}`;
}
