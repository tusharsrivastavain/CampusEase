import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { AppError, jsonError, jsonOk } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/rbac";
import { marketplaceEnquirySchema } from "@/lib/validators/listings";
import { enforceRateLimit } from "@/lib/security/rate-limit";

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    enforceRateLimit(req, "marketplace:enquiry", 20, 60_000);
    const user = await requireAuth(req);
    const { id } = await ctx.params;
    const item = await db.marketplaceItem.findUnique({ where: { id } });
    if (!item || item.status !== "ACTIVE") {
      throw new AppError("Listing is no longer available.", 404, "NOT_FOUND");
    }
    if (item.sellerId === user.id) {
      throw new AppError("You cannot message yourself about your own listing.", 400, "SELF_ENQUIRY");
    }

    const body = await req.json();
    const parsed = marketplaceEnquirySchema.parse(body);

    const enquiry = await db.$transaction(async (tx) => {
      const created = await tx.marketplaceEnquiry.create({
        data: {
          itemId: id,
          senderId: user.id,
          message: parsed.message,
          offeredPrice: parsed.offeredPrice ?? null,
        },
      });
      await tx.notification.create({
        data: {
          userId: item.sellerId,
          type: "ENQUIRY",
          title: `New enquiry: ${item.title}`,
          body: `${user.fullName} sent an enquiry${parsed.offeredPrice ? ` with offer ₹${parsed.offeredPrice}` : ""}.`,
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
