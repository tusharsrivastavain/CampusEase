import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { AppRole, UserStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { generateOpaqueToken, hashToken } from "./tokens";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "./supabase";

export const SESSION_COOKIE_NAME = "ce_session";
const SESSION_TTL_DAYS = 7;

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  emailVerified: boolean;
  ownerVerified: boolean;
  status: UserStatus;
  cityId: string | null;
  collegeId: string | null;
  course: string | null;
  branch: string | null;
  academicYear: number | null;
  monthlyBudget: number | null;
  onboardingCompleted: boolean;
  roles: AppRole[];
}

function shouldUseSecureCookie(req?: NextRequest): boolean {
  if (req) {
    const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    if (forwardedProto) return forwardedProto === "https";
    return req.nextUrl.protocol === "https:";
  }
  return (process.env.NEXT_PUBLIC_APP_URL ?? "").startsWith("https://");
}

export async function createSession(
  userId: string,
  meta?: { ipAddress?: string | null; userAgent?: string | null },
  req?: NextRequest
): Promise<{ token: string; expiresAt: Date }> {
  const token = generateOpaqueToken(32);
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await db.session.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
      ipAddress: meta?.ipAddress?.slice(0, 64) ?? null,
      userAgent: meta?.userAgent?.slice(0, 255) ?? null,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(req),
    path: "/",
    expires: expiresAt,
  });

  return { token, expiresAt };
}

export async function destroySession(req?: NextRequest): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    await db.session.deleteMany({ where: { tokenHash: hashToken(token) } }).catch(() => {});
  }
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(req),
    path: "/",
    maxAge: 0,
  });
}

function mapProfileToUser(profile: {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  emailVerified: boolean;
  ownerVerified: boolean;
  status: UserStatus;
  cityId: string | null;
  collegeId: string | null;
  course: string | null;
  branch: string | null;
  academicYear: number | null;
  monthlyBudget: number | null;
  onboardingCompleted: boolean;
  roles: { role: AppRole }[];
}): AuthenticatedUser {
  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.fullName,
    phone: profile.phone,
    avatarUrl: profile.avatarUrl,
    emailVerified: profile.emailVerified,
    ownerVerified: profile.ownerVerified,
    status: profile.status,
    cityId: profile.cityId,
    collegeId: profile.collegeId,
    course: profile.course,
    branch: profile.branch,
    academicYear: profile.academicYear,
    monthlyBudget: profile.monthlyBudget,
    onboardingCompleted: profile.onboardingCompleted,
    roles: profile.roles.map((r) => r.role),
  };
}

const PROFILE_AUTH_SELECT = {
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
  monthlyBudget: true,
  onboardingCompleted: true,
  roles: { select: { role: true } },
} as const;

export async function getCurrentUser(req?: NextRequest): Promise<AuthenticatedUser | null> {
  // Optional Supabase Auth provider path
  if (process.env.AUTH_PROVIDER === "supabase" && isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const profile = await db.profile.findFirst({
          where: {
            OR: [{ supabaseUserId: user.id }, { email: user.email ?? "" }],
          },
          select: PROFILE_AUTH_SELECT,
        });
        if (!profile || profile.status !== "ACTIVE") return null;
        return mapProfileToUser(profile);
      }
    } catch {
      return null;
    }
  }

  // Default PostgreSQL-backed DB session
  let token: string | undefined;
  if (req) {
    token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  } else {
    const cookieStore = await cookies();
    token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  }

  if (!token) return null;

  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      id: true,
      expiresAt: true,
      user: { select: PROFILE_AUTH_SELECT },
    },
  });

  if (!session) return null;
  if (session.expiresAt.getTime() <= Date.now()) {
    await db.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }
  if (session.user.status !== "ACTIVE") return null;

  return mapProfileToUser(session.user);
}
