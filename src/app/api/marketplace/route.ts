import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { jsonError, jsonOk, parsePagination } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/rbac";
import { marketplaceItemSchema } from "@/lib/validators/listings";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { sanitizeExternalUrl } from "@/lib/security/sanitize";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const { page, limit, skip } = parsePagination(sp, 12, 48);

    const where: Prisma.MarketplaceItemWhereInput = {
      status: { in: ["ACTIVE"] },
    };

    const q = sp.get("q")?.trim();
    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ];
    }

    const category = sp.get("category");
    if (category) where.category = category as Prisma.EnumMarketplaceCategoryFilter;

    const intent = sp.get("intent");
    if (intent) where.intent = intent as Prisma.EnumMarketplaceIntentFilter;

    const condition = sp.get("condition");
    if (condition) where.condition = condition as Prisma.EnumItemConditionFilter;

    const localityId = sp.get("localityId");
    if (localityId) where.localityId = localityId;

    if (sp.get("leavingCampus") === "true") where.isLeavingCampus = true;

    const maxPrice = Number(sp.get("maxPrice"));
    if (Number.isFinite(maxPrice) && maxPrice > 0) {
      where.price = { lte: maxPrice };
    }

    const sort = sp.get("sort") || "newest";
    const orderBy: Prisma.MarketplaceItemOrderByWithRelationInput =
      sort === "price_asc"
        ? { price: "asc" }
        : sort === "price_desc"
          ? { price: "desc" }
          : { createdAt: "desc" };

    const [items, total] = await Promise.all([
      db.marketplaceItem.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          city: { select: { id: true, name: true } },
          locality: { select: { id: true, name: true } },
          seller: { select: { id: true, fullName: true, course: true, academicYear: true } },
          images: { orderBy: { sortOrder: "asc" }, take: 3 },
          _count: { select: { enquiries: true } },
        },
      }),
      db.marketplaceItem.count({ where }),
    ]);

    return jsonOk({
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, "marketplace:create", 20, 60_000);
    const user = await requireAuth(req);
    const body = await req.json();
    const parsed = marketplaceItemSchema.parse(body);

    const safeImages = parsed.imageUrls
      .map((u) => sanitizeExternalUrl(u))
      .filter((u): u is string => Boolean(u));

    const item = await db.marketplaceItem.create({
      data: {
        sellerId: user.id,
        cityId: parsed.cityId,
        localityId: parsed.localityId,
        title: parsed.title,
        description: parsed.description,
        category: parsed.category,
        intent: parsed.intent,
        condition: parsed.condition,
        price: parsed.intent === "FREE" ? 0 : parsed.price,
        rentPerMonth: parsed.intent === "RENT" ? parsed.rentPerMonth ?? 0 : null,
        negotiable: parsed.intent === "FREE" ? false : parsed.negotiable,
        isLeavingCampus: parsed.isLeavingCampus,
        leavingDate: parsed.isLeavingCampus ? parsed.leavingDate ?? null : null,
        status: "ACTIVE",
        images: {
          create: safeImages.map((url, idx) => ({ url, sortOrder: idx })),
        },
      },
      include: { images: true, locality: { select: { name: true } } },
    });

    return jsonOk({ item }, 201);
  } catch (err) {
    return jsonError(err);
  }
}
