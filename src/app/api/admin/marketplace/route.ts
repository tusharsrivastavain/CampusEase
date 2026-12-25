import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { requireRole } from "@/lib/auth/rbac";
import { z } from "zod";
import { logAudit } from "@/lib/security/audit";

const moderateSchema = z.object({
  itemId: z.string().min(1),
  action: z.enum(["APPROVE", "REMOVE"]),
  reason: z.string().max(400).optional(),
});

export async function GET(req: NextRequest) {
  try {
    await requireRole(["ADMIN", "MODERATOR"], req);
    const items = await db.marketplaceItem.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        seller: { select: { fullName: true, email: true } },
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
    const parsed = moderateSchema.parse(await req.json());
    const item = await db.marketplaceItem.update({
      where: { id: parsed.itemId },
      data: { status: parsed.action === "APPROVE" ? "ACTIVE" : "REMOVED" },
    });
    await db.moderationAction.create({
      data: {
        moderatorId: actor.id,
        targetType: "MARKETPLACE_ITEM",
        targetId: parsed.itemId,
        action: parsed.action,
        reason: parsed.reason ?? null,
      },
    });
    await logAudit({
      actorId: actor.id,
      action: `ADMIN_MARKETPLACE_${parsed.action}`,
      entityType: "MARKETPLACE_ITEM",
      entityId: parsed.itemId,
    });
    return jsonOk({ item });
  } catch (err) {
    return jsonError(err);
  }
}
