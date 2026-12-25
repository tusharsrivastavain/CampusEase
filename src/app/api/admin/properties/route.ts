import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { requireRole } from "@/lib/auth/rbac";
import { z } from "zod";
import { logAudit } from "@/lib/security/audit";
import { getClientIp } from "@/lib/security/rate-limit";

const moderatePropertySchema = z.object({
  propertyId: z.string().min(1),
  action: z.enum(["VERIFY_AND_APPROVE", "APPROVE_UNVERIFIED", "REJECT", "REMOVE"]),
  reason: z.string().max(400).optional(),
});

export async function GET(req: NextRequest) {
  try {
    await requireRole(["ADMIN", "MODERATOR"], req);
    const items = await db.property.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        owner: { select: { fullName: true, email: true, ownerVerified: true } },
        locality: { select: { name: true } },
      },
    });
    return jsonOk({ items });
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const actor = await requireRole(["ADMIN", "MODERATOR"], req);
    const parsed = moderatePropertySchema.parse(await req.json());

    const data =
      parsed.action === "VERIFY_AND_APPROVE"
        ? {
            status: "ACTIVE" as const,
            verificationStatus: "VERIFIED" as const,
            verifiedAt: new Date(),
            verifiedBy: actor.id,
          }
        : parsed.action === "APPROVE_UNVERIFIED"
          ? { status: "ACTIVE" as const }
          : parsed.action === "REJECT"
            ? { status: "REJECTED" as const, verificationStatus: "REJECTED" as const }
            : { status: "REMOVED" as const };

    const property = await db.$transaction(async (tx) => {
      const updated = await tx.property.update({
        where: { id: parsed.propertyId },
        data,
      });
      await tx.moderationAction.create({
        data: {
          moderatorId: actor.id,
          targetType: "PROPERTY",
          targetId: parsed.propertyId,
          action: parsed.action,
          reason: parsed.reason ?? null,
        },
      });
      await tx.notification.create({
        data: {
          userId: updated.ownerId,
          type: "APPROVAL",
          title: `Property review update: ${updated.title}`,
          body: `Status set to ${parsed.action.replaceAll("_", " ")}.`,
          link: `/accommodation/${updated.id}`,
        },
      });
      return updated;
    });

    await logAudit({
      actorId: actor.id,
      action: `ADMIN_PROPERTY_${parsed.action}`,
      entityType: "PROPERTY",
      entityId: parsed.propertyId,
      metadata: { reason: parsed.reason ?? null },
      ipAddress: getClientIp(req),
    });

    return jsonOk({ property });
  } catch (err) {
    return jsonError(err);
  }
}
