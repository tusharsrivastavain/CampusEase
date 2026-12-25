import { NextRequest } from "next/server";
import { AppRole } from "@prisma/client";
import { AppError } from "@/lib/api-response";
import { AuthenticatedUser, getCurrentUser } from "./session";

export function hasRole(user: Pick<AuthenticatedUser, "roles"> | null, role: AppRole): boolean {
  if (!user) return false;
  return user.roles.includes(role);
}

export function hasAnyRole(user: Pick<AuthenticatedUser, "roles"> | null, roles: AppRole[]): boolean {
  if (!user) return false;
  return roles.some((role) => user.roles.includes(role));
}

export function isStaff(user: Pick<AuthenticatedUser, "roles"> | null): boolean {
  return hasAnyRole(user, ["ADMIN", "MODERATOR"]);
}

export function canManageProperty(
  user: AuthenticatedUser,
  propertyOwnerId: string
): boolean {
  return user.id === propertyOwnerId || isStaff(user);
}

export function canManageOwnedEntity(
  user: AuthenticatedUser,
  ownerId: string
): boolean {
  return user.id === ownerId || isStaff(user);
}

export async function requireAuth(req?: NextRequest): Promise<AuthenticatedUser> {
  const user = await getCurrentUser(req);
  if (!user) {
    throw new AppError("Please sign in to continue.", 401, "UNAUTHORIZED");
  }
  return user;
}

export async function requireRole(
  roles: AppRole[],
  req?: NextRequest
): Promise<AuthenticatedUser> {
  const user = await requireAuth(req);
  if (!hasAnyRole(user, roles)) {
    throw new AppError("You do not have permission to perform this action.", 403, "FORBIDDEN");
  }
  return user;
}
