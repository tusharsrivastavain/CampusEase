import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { forgotPasswordSchema } from "@/lib/validators/auth";
import { generateOpaqueToken, hashToken } from "@/lib/auth/tokens";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { sendTransactionalEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, "auth:forgot", 8, 60_000);
    const body = await req.json();
    const parsed = forgotPasswordSchema.parse(body);

    const profile = await db.profile.findUnique({
      where: { email: parsed.email },
      select: { id: true, email: true, fullName: true },
    });

    let emailConfigured = false;
    let devResetUrl: string | undefined;

    if (profile) {
      const rawToken = generateOpaqueToken(32);
      await db.authToken.create({
        data: {
          userId: profile.id,
          type: "PASSWORD_RESET",
          tokenHash: hashToken(rawToken),
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });

      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      const resetUrl = `${appUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;

      const result = await sendTransactionalEmail({
        to: profile.email,
        subject: "Reset your CampusEase password",
        text: `Reset your password (valid for 1 hour): ${resetUrl}`,
        html: `<p>Hi ${profile.fullName},</p><p>Use the link below to reset your password (expires in 1 hour):</p><p><a href="${resetUrl}">Reset Password</a></p>`,
      });
      emailConfigured = result.configured;
      if (process.env.NODE_ENV !== "production" && !result.configured) {
        devResetUrl = resetUrl;
      }
    }

    // Always return neutral response to prevent email enumeration
    return jsonOk({
      message:
        "If an account exists with that email, a password reset link has been generated.",
      emailConfigured,
      ...(devResetUrl ? { devResetUrl } : {}),
    });
  } catch (err) {
    return jsonError(err);
  }
}
