import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { generateOpaqueToken, hashToken } from "@/lib/auth/tokens";
import { validateUploadBuffer } from "@/lib/security/upload";
import { sanitizeCsvCell, sanitizeExternalUrl } from "@/lib/security/sanitize";
import { getSafeRedirectPath } from "@/lib/utils";
import { checkRateLimit } from "@/lib/security/rate-limit";

describe("Security primitives", () => {
  it("hashes and verifies passwords using scrypt with unique salts", async () => {
    const h1 = await hashPassword("StudentPass123");
    const h2 = await hashPassword("StudentPass123");
    expect(h1).not.toBe(h2);
    expect(h1.startsWith("scrypt:")).toBe(true);
    expect(await verifyPassword("StudentPass123", h1)).toBe(true);
    expect(await verifyPassword("WrongPass123", h1)).toBe(false);
    expect(await verifyPassword("StudentPass123", null)).toBe(false);
  });

  it("generates opaque tokens and deterministic SHA-256 hashes", () => {
    const t = generateOpaqueToken(32);
    expect(t.length).toBeGreaterThanOrEqual(40);
    expect(hashToken(t)).toBe(hashToken(t));
    expect(hashToken(t)).not.toBe(t);
  });

  it("validates upload buffers by magic bytes and rejects disguised files", () => {
    const fakePdf = Buffer.from("<html><script>alert(1)</script></html>");
    const bad = validateUploadBuffer(fakePdf, "notes.pdf", "application/pdf", "academic_pdf");
    expect(bad.ok).toBe(false);

    const realPdf = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n");
    const okPdf = validateUploadBuffer(realPdf, "bcs301.pdf", "application/pdf", "academic_pdf");
    expect(okPdf.ok).toBe(true);

    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
    const wrongPurpose = validateUploadBuffer(pngHeader, "pic.png", "image/png", "academic_pdf");
    expect(wrongPurpose.ok).toBe(false);

    const okImg = validateUploadBuffer(pngHeader, "../evil/pic.png", "image/png", "marketplace");
    expect(okImg.ok).toBe(true);
    if (okImg.ok) {
      expect(okImg.file.safeOriginalName).toBe("pic.png");
    }
  });

  it("neutralizes CSV formula injection payloads", () => {
    expect(sanitizeCsvCell("=CMD|'/C calc'!A0")).toBe("'=CMD|'/C calc'!A0");
    expect(sanitizeCsvCell("+SUM(A1:A2)")).toBe("'+SUM(A1:A2)");
    expect(sanitizeCsvCell("Normal text")).toBe("Normal text");
    expect(sanitizeCsvCell("Rent, Alpha 1")).toBe('"Rent, Alpha 1"');
  });

  it("blocks javascript: URLs and open redirects", () => {
    expect(sanitizeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeExternalUrl("https://example.com/img.png")).toBe("https://example.com/img.png");
    expect(sanitizeExternalUrl("/api/uploads/123")).toBe("/api/uploads/123");

    expect(getSafeRedirectPath("//evil.com")).toBe("/dashboard");
    expect(getSafeRedirectPath("https://evil.com")).toBe("/dashboard");
    expect(getSafeRedirectPath("/finance")).toBe("/finance");
  });

  it("enforces sliding-window rate limits", () => {
    const key = `test-rl-${Date.now()}`;
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    const third = checkRateLimit(key, 2, 10_000);
    expect(third.allowed).toBe(false);
    expect(third.remaining).toBe(0);
  });
});
