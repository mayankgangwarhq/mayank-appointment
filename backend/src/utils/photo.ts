import {
  ALLOWED_PHOTO_MIME_TYPES,
  AllowedPhotoMimeType,
  MAX_PHOTO_SIZE_BYTES,
} from "../config/constants.js";

export interface ValidatedPhotoPayload {
  bytes: Uint8Array;
  mimeType: AllowedPhotoMimeType;
  sizeBytes: number;
  extension: "jpg" | "png" | "webp";
}

function detectMimeTypeFromMagicBytes(
  bytes: Uint8Array
): AllowedPhotoMimeType | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // WEBP: "RIFF".... "WEBP"
  const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  const webp = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
  if (riff === "RIFF" && webp === "WEBP") {
    return "image/webp";
  }

  return null;
}

function getExtensionForMime(
  mime: AllowedPhotoMimeType
): "jpg" | "png" | "webp" {
  switch (mime) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
  }
}

export function validateImageBytes(
  bytes: Uint8Array,
  declaredMimeType?: string
): ValidatedPhotoPayload {
  if (!bytes || bytes.length === 0) {
    throw new Error("Captured photo is empty.");
  }

  if (bytes.length > MAX_PHOTO_SIZE_BYTES) {
    throw new Error(
      `Captured photo exceeds maximum allowed size of ${
        MAX_PHOTO_SIZE_BYTES / (1024 * 1024)
      } MB.`
    );
  }

  if (
    declaredMimeType &&
    !(ALLOWED_PHOTO_MIME_TYPES as readonly string[]).includes(declaredMimeType)
  ) {
    throw new Error(
      "Unsupported photo MIME type. Only JPEG, PNG, and WebP images are allowed."
    );
  }

  const detectedMime = detectMimeTypeFromMagicBytes(bytes);
  if (!detectedMime) {
    throw new Error(
      "Invalid image file signature. Only valid JPEG, PNG, and WebP photos are allowed."
    );
  }

  if (declaredMimeType && declaredMimeType !== detectedMime) {
    throw new Error("Photo file content does not match declared image type.");
  }

  return {
    bytes,
    mimeType: detectedMime,
    sizeBytes: bytes.length,
    extension: getExtensionForMime(detectedMime),
  };
}

export function parseAndValidatePhotoDataUrl(
  dataUrl: string
): ValidatedPhotoPayload {
  if (dataUrl.length > 4_500_000) {
    throw new Error(
      `Captured photo exceeds maximum allowed size of ${
        MAX_PHOTO_SIZE_BYTES / (1024 * 1024)
      } MB.`
    );
  }
  const match = dataUrl.match(
    /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/
  );
  if (!match) {
    throw new Error(
      "Invalid photo format. Expected a JPEG, PNG, or WebP image."
    );
  }

  const declaredMime = match[1];
  const binaryString = atob(match[2]);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return validateImageBytes(bytes, declaredMime);
}
