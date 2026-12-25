import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { AppError, jsonError, jsonOk } from "@/lib/api-response";
import { requireRole } from "@/lib/auth/rbac";
import { z } from "zod";
import { logAudit } from "@/lib/security/audit";
import { getClientIp } from "@/lib/security/rate-limit";

const patchUserSchema = z.object({
  userId: z.string().min(1),
  status: z.enum(["ACTIVE", "SUSPENDED"]).optional(),
  ownerVerified: z.boolean().optional(),
  addRole: z.enum(["STUDENT", "PROPERTY_OWNER", "MODERATOR", "ADMIN"]).optional(),
});

export async function GET(req: NextRequest) {
  try {
    await requireRole(["ADMIN", "MODERATOR"], req);
    const users = await db.profile.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        status: true,
        ownerVerified: true,
        emailVerified: true,
        createdAt: true,
        college: { select: { shortName: true, name: true } },
        roles: { select: { role: true } },
      },
    });
    return jsonOk({
      users: users.map((u) => ({ ...u, roles: u.roles.map((r) => r.role) })),
    });
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const actor = await requireRole(["ADMIN"], req);
    const parsed = patchUserSchema.parse(await req.json());

    if (parsed.userId === actor.id && parsed.status === "SUSPENDED") {
      throw new AppError("You cannot suspend your own administrator account.", 400, "SELF_ACTION");
    }

    await db.$transaction(async (tx) => {
      if (parsed.status !== undefined || parsed.ownerVerified !== undefined) {
        await tx.profile.update({
          where: { id: parsed.userId },
          data: {
            ...(parsed.status !== undefined ? { status: parsed.status } : {}),
            ...(parsed.ownerVerified !== undefined
              ? {
                  ownerVerified: parsed.ownerVerified,
                  ownerVerifiedAt: parsed.ownerVerified ? new Date() : null,
                }
              : {}),
          },
        });
        if (parsed.status === "SUSPENDED") {
          await tx.session.deleteMany({ where: { userId: parsed.userId } });
        }
      }
      if (parsed.addRole) {
        await tx.userRole.upsert({
          where: { userId_role: { userId: parsed.userId, role: parsed.addRole } },
          update: {},
          create: {
            userId: parsed.userId,
            role: parsed.addRole,
            assignedBy: actor.id,
          },
        });
      }
      await tx.moderationAction.create({
        data: {
          moderatorId: actor.id,
          targetType: "USER",
          targetId: parsed.userId,
          action: JSON.stringify({
            status: parsed.status,
            ownerVerified: parsed.ownerVerified,
            addRole: parsed.addRole,
          }),
        },
      });
    });

    await logAudit({
      actorId: actor.id,
      action: "ADMIN_USER_UPDATED",
      entityType: "PROFILE",
      entityId: parsed.userId,
      metadata: parsed,
      ipAddress: getClientIp(req),
    });

    return jsonOk({ updated: true });
  } catch (err) {
    return jsonError(err);
  }
}
