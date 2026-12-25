import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { AppError, jsonError, jsonOk } from "@/lib/api-response";
import { loginSchema } from "@/lib/validators/auth";
import { verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { enforceRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { logAudit } from "@/lib/security/audit";

export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, "auth:login", 15, 60_000);
    const body = await req.json();
    const parsed = loginSchema.parse(body);

    const profile = await db.profile.findUnique({
      where: { email: parsed.email },
      select: {
        id: true,
        email: true,
        passwordHash: true,
        fullName: true,
        emailVerified: true,
        ownerVerified: true,
        status: true,
        onboardingCompleted: true,
        roles: { select: { role: true } },
      },
    });

    if (!profile) {
      throw new AppError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
    }

    const valid = await verifyPassword(parsed.password, profile.passwordHash);
    if (!valid) {
      throw new AppError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
    }

    if (profile.status !== "ACTIVE") {
      throw new AppError(
        "Your account has been suspended. Please contact CampusEase support.",
        403,
        "ACCOUNT_SUSPENDED"
      );
    }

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
      action: "AUTH_LOGIN",
      entityType: "PROFILE",
      entityId: profile.id,
      ipAddress: getClientIp(req),
    });

    return jsonOk({
      user: {
        id: profile.id,
        email: profile.email,
        fullName: profile.fullName,
        emailVerified: profile.emailVerified,
        ownerVerified: profile.ownerVerified,
        onboardingCompleted: profile.onboardingCompleted,
        roles: profile.roles.map((r) => r.role),
      },
    });
  } catch (err) {
    return jsonError(err);
  }
}
