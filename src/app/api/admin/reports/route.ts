import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { requireRole } from "@/lib/auth/rbac";
import { z } from "zod";
import { logAudit } from "@/lib/security/audit";
import { getClientIp } from "@/lib/security/rate-limit";

const patchReportSchema = z.object({
  reportId: z.string().min(1),
  status: z.enum(["UNDER_REVIEW", "RESOLVED", "DISMISSED"]),
  resolutionNote: z.string().max(500).optional(),
});

export async function GET(req: NextRequest) {
  try {
    await requireRole(["ADMIN", "MODERATOR"], req);
    const reports = await db.userReport.findMany({
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 100,
      include: { reporter: { select: { fullName: true, email: true } } },
    });
    return jsonOk({ reports });
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const actor = await requireRole(["ADMIN", "MODERATOR"], req);
    const parsed = patchReportSchema.parse(await req.json());

    const report = await db.$transaction(async (tx) => {
      const updated = await tx.userReport.update({
        where: { id: parsed.reportId },
        data: {
          status: parsed.status,
          resolutionNote: parsed.resolutionNote ?? null,
          resolvedAt:
            parsed.status === "RESOLVED" || parsed.status === "DISMISSED" ? new Date() : null,
        },
      });
      await tx.moderationAction.create({
        data: {
          moderatorId: actor.id,
          targetType: "REPORT",
          targetId: parsed.reportId,
          action: parsed.status,
          reason: parsed.resolutionNote ?? null,
        },
      });
      return updated;
    });

    await logAudit({
      actorId: actor.id,
      action: `ADMIN_REPORT_${parsed.status}`,
      entityType: "USER_REPORT",
      entityId: parsed.reportId,
      ipAddress: getClientIp(req),
    });

    return jsonOk({ report });
  } catch (err) {
    return jsonError(err);
  }
}
