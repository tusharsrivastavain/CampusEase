import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { AppError, jsonError, jsonOk } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/rbac";
import { propertyEnquirySchema } from "@/lib/validators/listings";
import { enforceRateLimit } from "@/lib/security/rate-limit";

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    enforceRateLimit(req, "properties:enquiry", 15, 60_000);
    const user = await requireAuth(req);
    const { id } = await ctx.params;
    const property = await db.property.findUnique({ where: { id } });
    if (!property || property.status !== "ACTIVE") {
      throw new AppError("Property not available.", 404, "NOT_FOUND");
    }
    if (property.ownerId === user.id) {
      throw new AppError("You cannot send an enquiry to your own property.", 400, "SELF_ENQUIRY");
    }

    const body = await req.json();
    const parsed = propertyEnquirySchema.parse(body);

    const enquiry = await db.$transaction(async (tx) => {
      const created = await tx.propertyEnquiry.create({
        data: {
          propertyId: id,
          senderId: user.id,
          message: parsed.message,
          moveInDate: parsed.moveInDate ?? null,
          contactPhone: parsed.contactPhone || user.phone || null,
        },
      });
      await tx.notification.create({
        data: {
          userId: property.ownerId,
          type: "ENQUIRY",
          title: `New enquiry for ${property.title}`,
          body: `${user.fullName} sent an accommodation enquiry.`,
          link: "/messages",
        },
      });
      return created;
    });

    return jsonOk({ enquiry }, 201);
  } catch (err) {
    return jsonError(err);
  }
}
