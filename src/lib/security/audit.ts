import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

export async function logAudit(params: {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string | null;
}): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        actorId: params.actorId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        metadata: params.metadata ?? undefined,
        ipAddress: params.ipAddress?.slice(0, 64) ?? null,
      },
    });
  } catch (err) {
    console.error("[AUDIT_LOG_ERROR]", err);
  }
}
