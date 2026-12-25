import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { requireRole } from "@/lib/auth/rbac";
import { z } from "zod";
import { logAudit } from "@/lib/security/audit";
import { getClientIp } from "@/lib/security/rate-limit";

const moderateResourceSchema = z.object({
  resourceId: z.string().min(1),
  action: z.enum(["APPROVE", "REJECT"]),
  reason: z.string().max(400).optional(),
});

export async function GET(req: NextRequest) {
  try {
    await requireRole(["ADMIN", "MODERATOR"], req);
    const items = await db.academicResource.findMany({
      orderBy: [{ verificationStatus: "asc" }, { createdAt: "desc" }],
      take: 100,
      include: {
        subject: { select: { subjectCode: true, subjectName: true, semester: true } },
        uploader: { select: { fullName: true, email: true } },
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
    const parsed = moderateResourceSchema.parse(await req.json());

    const resource = await db.$transaction(async (tx) => {
      const updated = await tx.academicResource.update({
        where: { id: parsed.resourceId },
        data:
          parsed.action === "APPROVE"
            ? {
                verificationStatus: "VERIFIED",
                approvedById: actor.id,
                approvedAt: new Date(),
                rejectionReason: null,
              }
            : {
                verificationStatus: "REJECTED",
                rejectionReason: parsed.reason || "Did not meet verification guidelines.",
              },
      });
      await tx.moderationAction.create({
        data: {
          moderatorId: actor.id,
          targetType: "ACADEMIC_RESOURCE",
          targetId: parsed.resourceId,
          action: parsed.action,
          reason: parsed.reason ?? null,
        },
      });
      await tx.notification.create({
        data: {
          userId: updated.uploaderId,
          type: "APPROVAL",
          title:
            parsed.action === "APPROVE"
              ? `Approved: ${updated.title}`
              : `Changes requested: ${updated.title}`,
          body:
            parsed.action === "APPROVE"
              ? "Your uploaded academic resource is now published."
              : parsed.reason || "Please review and resubmit.",
          link: "/academics",
        },
      });
      return updated;
    });

    await logAudit({
      actorId: actor.id,
      action: `ADMIN_RESOURCE_${parsed.action}`,
      entityType: "ACADEMIC_RESOURCE",
      entityId: parsed.resourceId,
      ipAddress: getClientIp(req),
    });

    return jsonOk({ resource });
  } catch (err) {
    return jsonError(err);
  }
}
