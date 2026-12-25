import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { AppError, jsonError, jsonOk } from "@/lib/api-response";
import { resetPasswordSchema } from "@/lib/validators/auth";
import { hashToken } from "@/lib/auth/tokens";
import { hashPassword } from "@/lib/auth/password";
import { enforceRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { logAudit } from "@/lib/security/audit";

export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, "auth:reset", 10, 60_000);
    const body = await req.json();
    const parsed = resetPasswordSchema.parse(body);

    const record = await db.authToken.findUnique({
      where: { tokenHash: hashToken(parsed.token) },
    });

    if (!record || record.type !== "PASSWORD_RESET" || record.usedAt) {
      throw new AppError("Password reset link is invalid or already used.", 400, "INVALID_TOKEN");
    }
    if (record.expiresAt.getTime() < Date.now()) {
      throw new AppError("Password reset link has expired.", 400, "TOKEN_EXPIRED");
    }

    const newHash = await hashPassword(parsed.password);
    await db.$transaction([
      db.profile.update({
        where: { id: record.userId },
        data: { passwordHash: newHash },
      }),
      db.authToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      // Revoke all existing sessions after password change
      db.session.deleteMany({ where: { userId: record.userId } }),
    ]);

    await logAudit({
      actorId: record.userId,
      action: "AUTH_PASSWORD_RESET",
      entityType: "PROFILE",
      entityId: record.userId,
      ipAddress: getClientIp(req),
    });

    return jsonOk({ reset: true });
  } catch (err) {
    return jsonError(err);
  }
}
