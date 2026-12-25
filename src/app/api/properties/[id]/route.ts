import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { AppError, jsonError, jsonOk } from "@/lib/api-response";
import { getCurrentUser } from "@/lib/auth/session";
import { canManageProperty, isStaff, requireAuth } from "@/lib/auth/rbac";
import { propertySchema } from "@/lib/validators/listings";
import { z } from "zod";
import { logAudit } from "@/lib/security/audit";
import { getClientIp } from "@/lib/security/rate-limit";

const patchPropertySchema = propertySchema.partial().extend({
  status: z.enum(["ACTIVE", "PAUSED"]).optional(),
});

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getCurrentUser(req);

    const property = await db.property.findUnique({
      where: { id },
      include: {
        city: { select: { id: true, name: true, state: true } },
        locality: { select: { id: true, name: true, latitude: true, longitude: true, pincode: true } },
        nearestCollege: { select: { id: true, name: true, shortName: true } },
        owner: { select: { id: true, fullName: true, ownerVerified: true, createdAt: true } },
        images: { orderBy: { sortOrder: "asc" } },
        amenities: { select: { name: true } },
        reviews: {
          orderBy: { createdAt: "desc" },
          include: { author: { select: { id: true, fullName: true, course: true } } },
        },
      },
    });

    if (!property) throw new AppError("Property not found.", 404, "NOT_FOUND");
    if (
      property.status !== "ACTIVE" &&
      (!user || !canManageProperty(user, property.ownerId))
    ) {
      throw new AppError("Property not found.", 404, "NOT_FOUND");
    }

    const avgRating =
      property.reviews.length > 0
        ? Number(
            (
              property.reviews.reduce((sum, r) => sum + r.rating, 0) / property.reviews.length
            ).toFixed(1)
          )
        : null;

    const saved = user
      ? await db.savedListing.findUnique({
          where: {
            userId_targetType_targetId: {
              userId: user.id,
              targetType: "PROPERTY",
              targetId: property.id,
            },
          },
        })
      : null;

    return jsonOk({ property: { ...property, avgRating, isSaved: Boolean(saved) } });
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await requireAuth(req);
    const existing = await db.property.findUnique({ where: { id } });
    if (!existing) throw new AppError("Property not found.", 404, "NOT_FOUND");
    if (!canManageProperty(user, existing.ownerId)) {
      throw new AppError("Forbidden.", 403, "FORBIDDEN");
    }

    const body = await req.json();
    const parsed = patchPropertySchema.parse(body);

    // Owners cannot directly promote rejected/removed listings without staff review
    let nextStatus = existing.status;
    if (parsed.status) {
      if (isStaff(user) || existing.status === "ACTIVE" || existing.status === "PAUSED") {
        nextStatus = parsed.status;
      }
    }

    const updated = await db.property.update({
      where: { id },
      data: {
        ...(parsed.title !== undefined ? { title: parsed.title } : {}),
        ...(parsed.description !== undefined ? { description: parsed.description } : {}),
        ...(parsed.monthlyRent !== undefined ? { monthlyRent: parsed.monthlyRent } : {}),
        ...(parsed.securityDeposit !== undefined ? { securityDeposit: parsed.securityDeposit } : {}),
        ...(parsed.brokerageAmount !== undefined ? { brokerageAmount: parsed.brokerageAmount } : {}),
        ...(parsed.electricityCharges !== undefined
          ? { electricityCharges: parsed.electricityCharges }
          : {}),
        ...(parsed.foodAvailable !== undefined ? { foodAvailable: parsed.foodAvailable } : {}),
        ...(parsed.wifiAvailable !== undefined ? { wifiAvailable: parsed.wifiAvailable } : {}),
        ...(parsed.sharingCapacity !== undefined ? { sharingCapacity: parsed.sharingCapacity } : {}),
        status: nextStatus,
      },
    });

    await logAudit({
      actorId: user.id,
      action: "PROPERTY_UPDATED",
      entityType: "PROPERTY",
      entityId: id,
      metadata: { status: nextStatus },
      ipAddress: getClientIp(req),
    });

    return jsonOk({ property: updated });
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await requireAuth(req);
    const existing = await db.property.findUnique({ where: { id } });
    if (!existing) throw new AppError("Property not found.", 404, "NOT_FOUND");
    if (!canManageProperty(user, existing.ownerId)) {
      throw new AppError("Forbidden.", 403, "FORBIDDEN");
    }

    await db.property.delete({ where: { id } });
    await logAudit({
      actorId: user.id,
      action: "PROPERTY_DELETED",
      entityType: "PROPERTY",
      entityId: id,
      ipAddress: getClientIp(req),
    });

    return jsonOk({ deleted: true });
  } catch (err) {
    return jsonError(err);
  }
}
