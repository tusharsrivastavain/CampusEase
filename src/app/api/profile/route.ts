import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/rbac";
import { profileUpdateSchema } from "@/lib/validators/auth";
import { sanitizeExternalUrl } from "@/lib/security/sanitize";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const profile = await db.profile.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        avatarUrl: true,
        emailVerified: true,
        ownerVerified: true,
        status: true,
        cityId: true,
        collegeId: true,
        course: true,
        branch: true,
        academicYear: true,
        preferredAccommodation: true,
        monthlyBudget: true,
        onboardingCompleted: true,
        createdAt: true,
        city: { select: { id: true, name: true, state: true } },
        college: { select: { id: true, name: true, shortName: true } },
        roles: { select: { role: true } },
      },
    });
    return jsonOk({
      profile: profile
        ? { ...profile, roles: profile.roles.map((r) => r.role) }
        : null,
    });
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json();
    const parsed = profileUpdateSchema.parse(body);

    const safeAvatar =
      parsed.avatarUrl === undefined ? undefined : sanitizeExternalUrl(parsed.avatarUrl);

    // Notice: roles, ownerVerified, emailVerified, and status are intentionally NOT assignable here.
    const updated = await db.profile.update({
      where: { id: user.id },
      data: {
        ...(parsed.fullName !== undefined ? { fullName: parsed.fullName } : {}),
        ...(parsed.phone !== undefined ? { phone: parsed.phone || null } : {}),
        ...(safeAvatar !== undefined ? { avatarUrl: safeAvatar } : {}),
        ...(parsed.cityId !== undefined ? { cityId: parsed.cityId || null } : {}),
        ...(parsed.collegeId !== undefined ? { collegeId: parsed.collegeId || null } : {}),
        ...(parsed.course !== undefined ? { course: parsed.course || null } : {}),
        ...(parsed.branch !== undefined ? { branch: parsed.branch || null } : {}),
        ...(parsed.academicYear !== undefined ? { academicYear: parsed.academicYear } : {}),
        ...(parsed.preferredAccommodation !== undefined
          ? { preferredAccommodation: parsed.preferredAccommodation }
          : {}),
        ...(parsed.monthlyBudget !== undefined ? { monthlyBudget: parsed.monthlyBudget } : {}),
        ...(parsed.onboardingCompleted !== undefined
          ? { onboardingCompleted: parsed.onboardingCompleted }
          : {}),
      },
      select: {
        id: true,
        fullName: true,
        phone: true,
        avatarUrl: true,
        cityId: true,
        collegeId: true,
        course: true,
        branch: true,
        academicYear: true,
        preferredAccommodation: true,
        monthlyBudget: true,
        onboardingCompleted: true,
      },
    });

    return jsonOk({ profile: updated });
  } catch (err) {
    return jsonError(err);
  }
}
