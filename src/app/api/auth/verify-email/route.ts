import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { AppError, jsonError, jsonOk } from "@/lib/api-response";
import { hashToken } from "@/lib/auth/tokens";
import { enforceRateLimit } from "@/lib/security/rate-limit";

export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, "auth:verify", 15, 60_000);
    const body = await req.json();
    const token = typeof body?.token === "string" ? body.token.trim() : "";
    if (token.length < 16) {
      throw new AppError("Invalid verification token.", 400, "INVALID_TOKEN");
    }

    const tokenHash = hashToken(token);
    const record = await db.authToken.findUnique({ where: { tokenHash } });
    if (!record || record.type !== "EMAIL_VERIFY" || record.usedAt) {
      throw new AppError("Verification link is invalid or already used.", 400, "INVALID_TOKEN");
    }
    if (record.expiresAt.getTime() < Date.now()) {
      throw new AppError("Verification link has expired.", 400, "TOKEN_EXPIRED");
    }

    await db.$transaction([
      db.profile.update({
        where: { id: record.userId },
        data: { emailVerified: true, emailVerifiedAt: new Date() },
      }),
      db.authToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
    ]);

    return jsonOk({ verified: true });
  } catch (err) {
    return jsonError(err);
  }
}
