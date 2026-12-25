import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { AppError, jsonError, jsonOk } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/rbac";
import { z } from "zod";

const replySchema = z.object({
  kind: z.enum(["property", "marketplace"]),
  enquiryId: z.string().min(1),
  reply: z.string().trim().min(2).max(1000),
});

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);

    const [propertyEnquiries, marketplaceEnquiries] = await Promise.all([
      db.propertyEnquiry.findMany({
        where: {
          OR: [{ senderId: user.id }, { property: { ownerId: user.id } }],
        },
        orderBy: { createdAt: "desc" },
        take: 50,
        include: {
          property: { select: { id: true, title: true, ownerId: true, monthlyRent: true } },
          sender: { select: { id: true, fullName: true, email: true } },
        },
      }),
      db.marketplaceEnquiry.findMany({
        where: {
          OR: [{ senderId: user.id }, { item: { sellerId: user.id } }],
        },
        orderBy: { createdAt: "desc" },
        take: 50,
        include: {
          item: { select: { id: true, title: true, sellerId: true, price: true, intent: true } },
          sender: { select: { id: true, fullName: true, email: true } },
        },
      }),
    ]);

    return jsonOk({ propertyEnquiries, marketplaceEnquiries });
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const parsed = replySchema.parse(await req.json());

    if (parsed.kind === "property") {
      const enq = await db.propertyEnquiry.findUnique({
        where: { id: parsed.enquiryId },
        include: { property: { select: { ownerId: true, title: true } } },
      });
      if (!enq || enq.property.ownerId !== user.id) {
        throw new AppError("Forbidden.", 403, "FORBIDDEN");
      }
      const updated = await db.$transaction(async (tx) => {
        const res = await tx.propertyEnquiry.update({
          where: { id: parsed.enquiryId },
          data: { ownerReply: parsed.reply, repliedAt: new Date() },
        });
        await tx.notification.create({
          data: {
            userId: enq.senderId,
            type: "ENQUIRY",
            title: `Reply from owner: ${enq.property.title}`,
            body: parsed.reply.slice(0, 120),
            link: "/messages",
          },
        });
        return res;
      });
      return jsonOk({ enquiry: updated });
    } else {
      const enq = await db.marketplaceEnquiry.findUnique({
        where: { id: parsed.enquiryId },
        include: { item: { select: { sellerId: true, title: true } } },
      });
      if (!enq || enq.item.sellerId !== user.id) {
        throw new AppError("Forbidden.", 403, "FORBIDDEN");
      }
      const updated = await db.$transaction(async (tx) => {
        const res = await tx.marketplaceEnquiry.update({
          where: { id: parsed.enquiryId },
          data: { sellerReply: parsed.reply, repliedAt: new Date() },
        });
        await tx.notification.create({
          data: {
            userId: enq.senderId,
            type: "ENQUIRY",
            title: `Seller replied: ${enq.item.title}`,
            body: parsed.reply.slice(0, 120),
            link: "/messages",
          },
        });
        return res;
      });
      return jsonOk({ enquiry: updated });
    }
  } catch (err) {
    return jsonError(err);
  }
}
