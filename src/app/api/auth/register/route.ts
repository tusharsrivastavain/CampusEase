import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { AppError, jsonError, jsonOk } from "@/lib/api-response";
import { registerSchema } from "@/lib/validators/auth";
import { hashPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { generateOpaqueToken, hashToken } from "@/lib/auth/tokens";
import { enforceRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { logAudit } from "@/lib/security/audit";
import { sendTransactionalEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, "auth:register", 10, 60_000);
    const body = await req.json();
    const parsed = registerSchema.parse(body);

    const existing = await db.profile.findUnique({ where: { email: parsed.email } });
    if (existing) {
      throw new AppError("An account with this email already exists.", 409, "EMAIL_EXISTS");
    }

    const passwordHash = await hashPassword(parsed.password);
    // Explicitly restrict self-registration to STUDENT or PROPERTY_OWNER (never ADMIN/MODERATOR)
    const assignedRole = parsed.accountType === "PROPERTY_OWNER" ? "PROPERTY_OWNER" : "STUDENT";

    const hasAcademicDetails = Boolean(
      assignedRole === "STUDENT" && parsed.course && parsed.branch && parsed.academicYear
    );

    const profile = await db.profile.create({
      data: {
        email: parsed.email,
        passwordHash,
        fullName: parsed.fullName,
        phone: parsed.phone || null,
        collegeId: assignedRole === "STUDENT" ? parsed.collegeId || null : null,
        course: assignedRole === "STUDENT" ? parsed.course || null : null,
        branch: assignedRole === "STUDENT" ? parsed.branch || null : null,
        academicYear: assignedRole === "STUDENT" ? parsed.academicYear ?? null : null,
        onboardingCompleted: hasAcademicDetails,
        emailVerified: false,
        roles: {
          create: { role: assignedRole },
        },
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        course: true,
        branch: true,
        academicYear: true,
        emailVerified: true,
        onboardingCompleted: true,
        roles: { select: { role: true } },
      },
    });

    // Generate email verification token
    const rawVerifyToken = generateOpaqueToken(32);
    await db.authToken.create({
      data: {
        userId: profile.id,
        type: "EMAIL_VERIFY",
        tokenHash: hashToken(rawVerifyToken),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const verifyUrl = `${appUrl}/verify-email?token=${encodeURIComponent(rawVerifyToken)}`;

    const emailResult = await sendTransactionalEmail({
      to: profile.email,
      subject: "Verify your CampusEase email address",
      text: `Welcome to CampusEase! Verify your email: ${verifyUrl}`,
      html: `<p>Welcome to <strong>CampusEase</strong>, ${profile.fullName}.</p><p>Please verify your email address:</p><p><a href="${verifyUrl}">Verify Email</a></p>`,
    });

    await createSession(
      profile.id,
      {
        ipAddress: getClientIp(req),
        userAgent: req.headers.get("user-agent"),
      },
      req
    );

    await logAudit({
      actorId: profile.id,
      action: "AUTH_REGISTER",
      entityType: "PROFILE",
      entityId: profile.id,
      metadata: { role: assignedRole, emailSent: emailResult.sent },
      ipAddress: getClientIp(req),
    });

    return jsonOk(
      {
        user: {
          ...profile,
          roles: profile.roles.map((r) => r.role),
        },
        emailVerification: {
          sent: emailResult.sent,
          configured: emailResult.configured,
          // Only expose dev verification link when not in production and email provider is unconfigured
          ...(process.env.NODE_ENV !== "production" && !emailResult.configured
            ? { devVerifyUrl: verifyUrl }
            : {}),
        },
      },
      201
    );
  } catch (err) {
    return jsonError(err);
  }
}
