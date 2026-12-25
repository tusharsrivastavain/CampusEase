import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { AppError, jsonError, jsonOk } from "@/lib/api-response";
import { getCurrentUser } from "@/lib/auth/session";
import { canManageOwnedEntity, requireAuth } from "@/lib/auth/rbac";
import { z } from "zod";

const patchSchema = z.object({
  status: z.enum(["ACTIVE", "PAUSED", "SOLD", "RENTED"]).optional(),
  price: z.coerce.number().int().min(0).max(500000).optional(),
  description: z.string().trim().min(10).max(2500).optional(),
});

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getCurrentUser(req);
    const item = await db.marketplaceItem.findUnique({
      where: { id },
      include: {
        city: { select: { id: true, name: true } },
        locality: { select: { id: true, name: true } },
        seller: {
          select: {
            id: true,
            fullName: true,
            course: true,
            branch: true,
            academicYear: true,
            createdAt: true,
            college: { select: { name: true, shortName: true } },
          },
        },
        images: { orderBy: { sortOrder: "asc" } },
      },
    });
    if (!item) throw new AppError("Listing not found.", 404, "NOT_FOUND");
    if (
      item.status === "REMOVED" &&
      (!user || !canManageOwnedEntity(user, item.sellerId))
    ) {
      throw new AppError("Listing not found.", 404, "NOT_FOUND");
    }

    const saved = user
      ? await db.savedListing.findUnique({
          where: {
            userId_targetType_targetId: {
              userId: user.id,
              targetType: "MARKETPLACE_ITEM",
              targetId: item.id,
            },
          },
        })
      : null;

    return jsonOk({ item: { ...item, isSaved: Boolean(saved) } });
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await requireAuth(req);
    const existing = await db.marketplaceItem.findUnique({ where: { id } });
    if (!existing) throw new AppError("Listing not found.", 404, "NOT_FOUND");
    if (!canManageOwnedEntity(user, existing.sellerId)) {
      throw new AppError("Forbidden.", 403, "FORBIDDEN");
    }

    const body = await req.json();
    const parsed = patchSchema.parse(body);

    const item = await db.marketplaceItem.update({
      where: { id },
      data: parsed,
    });
    return jsonOk({ item });
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await requireAuth(req);
    const existing = await db.marketplaceItem.findUnique({ where: { id } });
    if (!existing) throw new AppError("Listing not found.", 404, "NOT_FOUND");
    if (!canManageOwnedEntity(user, existing.sellerId)) {
      throw new AppError("Forbidden.", 403, "FORBIDDEN");
    }
    await db.marketplaceItem.delete({ where: { id } });
    return jsonOk({ deleted: true });
  } catch (err) {
    return jsonError(err);
  }
}
