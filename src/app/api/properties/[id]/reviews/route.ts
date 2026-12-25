import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { AppError, jsonError, jsonOk } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/rbac";
import { propertyReviewSchema } from "@/lib/validators/listings";
import { enforceRateLimit } from "@/lib/security/rate-limit";

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    enforceRateLimit(req, "properties:review", 10, 60_000);
    const user = await requireAuth(req);
    const { id } = await ctx.params;

    const property = await db.property.findUnique({ where: { id } });
    if (!property) throw new AppError("Property not found.", 404, "NOT_FOUND");
    if (property.ownerId === user.id) {
      throw new AppError("Owners cannot review their own properties.", 403, "FORBIDDEN");
    }

    // Check whether user has a verified stay enquiry for honest badging
    const verifiedStay = await db.propertyEnquiry.findFirst({
      where: { propertyId: id, senderId: user.id, stayVerified: true },
    });

    const body = await req.json();
    const parsed = propertyReviewSchema.parse(body);

    const review = await db.propertyReview.upsert({
      where: { propertyId_authorId: { propertyId: id, authorId: user.id } },
      update: { rating: parsed.rating, comment: parsed.comment },
      create: {
        propertyId: id,
        authorId: user.id,
        rating: parsed.rating,
        comment: parsed.comment,
        stayVerified: Boolean(verifiedStay),
      },
      include: { author: { select: { id: true, fullName: true, course: true } } },
    });

    return jsonOk({ review }, 201);
  } catch (err) {
    return jsonError(err);
  }
}
