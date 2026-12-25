import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { AppError, jsonError, jsonOk } from "@/lib/api-response";
import { canManageOwnedEntity, requireAuth } from "@/lib/auth/rbac";
import { z } from "zod";

const patchRelocationSchema = z.object({
  status: z.enum(["ACTIVE", "PAUSED", "REMOVED"]).optional(),
  ownerApprovalStatus: z
    .enum(["NOT_REQUESTED", "PENDING_OWNER_APPROVAL", "OWNER_APPROVED", "DECLINED"])
    .optional(),
});

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const post = await db.relocationPost.findUnique({
      where: { id },
      include: {
        city: { select: { name: true } },
        locality: { select: { name: true } },
        author: { select: { id: true, fullName: true, course: true, academicYear: true } },
      },
    });
    if (!post) throw new AppError("Relocation post not found.", 404, "NOT_FOUND");
    return jsonOk({ post });
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await requireAuth(req);
    const existing = await db.relocationPost.findUnique({ where: { id } });
    if (!existing) throw new AppError("Relocation post not found.", 404, "NOT_FOUND");
    if (!canManageOwnedEntity(user, existing.authorId)) {
      throw new AppError("Forbidden.", 403, "FORBIDDEN");
    }
    const parsed = patchRelocationSchema.parse(await req.json());
    const post = await db.relocationPost.update({ where: { id }, data: parsed });
    return jsonOk({ post });
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await requireAuth(req);
    const existing = await db.relocationPost.findUnique({ where: { id } });
    if (!existing) throw new AppError("Relocation post not found.", 404, "NOT_FOUND");
    if (!canManageOwnedEntity(user, existing.authorId)) {
      throw new AppError("Forbidden.", 403, "FORBIDDEN");
    }
    await db.relocationPost.delete({ where: { id } });
    return jsonOk({ deleted: true });
  } catch (err) {
    return jsonError(err);
  }
}
