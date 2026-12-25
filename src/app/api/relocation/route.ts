import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { jsonError, jsonOk, parsePagination } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/rbac";
import { relocationPostSchema } from "@/lib/validators/listings";
import { enforceRateLimit } from "@/lib/security/rate-limit";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const { page, limit, skip } = parsePagination(sp, 12, 48);

    const where: Prisma.RelocationPostWhereInput = { status: "ACTIVE" };
    const localityId = sp.get("localityId");
    if (localityId) where.localityId = localityId;
    const ownerApproval = sp.get("ownerApproval");
    if (ownerApproval) {
      where.ownerApprovalStatus = ownerApproval as Prisma.EnumOwnerApprovalStatusFilter;
    }
    if (sp.get("furniture") === "true") where.furnitureAvailable = true;

    const [items, total] = await Promise.all([
      db.relocationPost.findMany({
        where,
        skip,
        take: limit,
        orderBy: { vacancyDate: "asc" },
        include: {
          city: { select: { id: true, name: true } },
          locality: { select: { id: true, name: true } },
          author: { select: { id: true, fullName: true, course: true, academicYear: true } },
        },
      }),
      db.relocationPost.count({ where }),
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
    enforceRateLimit(req, "relocation:create", 15, 60_000);
    const user = await requireAuth(req);
    const body = await req.json();
    const parsed = relocationPostSchema.parse(body);

    const post = await db.relocationPost.create({
      data: {
        authorId: user.id,
        cityId: parsed.cityId,
        localityId: parsed.localityId,
        title: parsed.title,
        description: parsed.description,
        addressHint: parsed.addressHint,
        accommodationType: parsed.accommodationType,
        vacancyDate: parsed.vacancyDate,
        currentMonthlyRent: parsed.currentMonthlyRent,
        securityDeposit: parsed.securityDeposit,
        furnitureAvailable: parsed.furnitureAvailable,
        furnitureDetails: parsed.furnitureDetails || null,
        ownerApprovalStatus: parsed.ownerApprovalStatus,
        status: "ACTIVE",
      },
      include: { locality: { select: { name: true } } },
    });

    return jsonOk({ post }, 201);
  } catch (err) {
    return jsonError(err);
  }
}
