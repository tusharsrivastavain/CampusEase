import path from "path";
import { UPLOAD_LIMITS } from "@/lib/constants";

export type UploadPurpose = "avatar" | "property" | "marketplace" | "academic_pdf";

export interface ValidatedUpload {
  mimeType: string;
  extension: string;
  safeOriginalName: string;
  sizeBytes: number;
}

function detectMimeByMagicBytes(buf: Buffer): string | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  if (buf.length >= 5 && buf.subarray(0, 5).toString("ascii") === "%PDF-") {
    return "application/pdf";
  }
  return null;
}

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};

export function sanitizeOriginalFilename(name: string): string {
  const base = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, "_");
  return base.slice(0, 120) || "upload";
}

export function validateUploadBuffer(
  buffer: Buffer,
  originalName: string,
  declaredMime: string,
  purpose: UploadPurpose
): { ok: true; file: ValidatedUpload } | { ok: false; error: string } {
  if (!buffer || buffer.length === 0) {
    return { ok: false, error: "File is empty." };
  }

  const detectedMime = detectMimeByMagicBytes(buffer);
  if (!detectedMime) {
    return {
      ok: false,
      error: "Unsupported or corrupted file format. Allowed: JPEG, PNG, WebP, or PDF.",
    };
  }

  if (purpose === "academic_pdf") {
    if (detectedMime !== "application/pdf") {
      return { ok: false, error: "Academic resources must be valid PDF documents." };
    }
    if (buffer.length > UPLOAD_LIMITS.PDF_MAX_BYTES) {
      return { ok: false, error: "PDF file size must not exceed 10 MB." };
    }
  } else {
    if (!UPLOAD_LIMITS.ALLOWED_IMAGE_TYPES.includes(detectedMime as "image/jpeg" | "image/png" | "image/webp")) {
      return { ok: false, error: "Only JPEG, PNG, and WebP images are allowed." };
    }
    if (buffer.length > UPLOAD_LIMITS.IMAGE_MAX_BYTES) {
      return { ok: false, error: "Image size must not exceed 5 MB." };
    }
  }

  // Ensure declared MIME is compatible (if provided)
  if (declaredMime && declaredMime !== "application/octet-stream" && declaredMime !== detectedMime) {
    if (!(declaredMime === "image/jpg" && detectedMime === "image/jpeg")) {
      return { ok: false, error: "File content does not match its declared MIME type." };
    }
  }

  const extension = MIME_TO_EXT[detectedMime];
  if (!extension) {
    return { ok: false, error: "File extension is not allowed." };
  }

  return {
    ok: true,
    file: {
      mimeType: detectedMime,
      extension,
      safeOriginalName: sanitizeOriginalFilename(originalName),
      sizeBytes: buffer.length,
    },
  };
}
