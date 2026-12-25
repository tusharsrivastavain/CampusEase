import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { jsonError, jsonOk, parsePagination } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/rbac";
import { communityPostSchema } from "@/lib/validators/modules";
import { enforceRateLimit } from "@/lib/security/rate-limit";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const { page, limit, skip } = parsePagination(sp, 15, 50);

    const where: Prisma.CommunityPostWhereInput = { status: "ACTIVE" };
    const type = sp.get("type");
    if (type) where.type = type as Prisma.EnumCommunityPostTypeFilter;
    const localityId = sp.get("localityId");
    if (localityId) where.localityId = localityId;
    const collegeId = sp.get("collegeId");
    if (collegeId) where.collegeId = collegeId;
    const q = sp.get("q")?.trim();
    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { body: { contains: q, mode: "insensitive" } },
      ];
    }

    const [items, total] = await Promise.all([
      db.communityPost.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          author: { select: { id: true, fullName: true, course: true, academicYear: true } },
          locality: { select: { id: true, name: true } },
          college: { select: { id: true, name: true, shortName: true } },
          _count: { select: { comments: true } },
        },
      }),
      db.communityPost.count({ where }),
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
    enforceRateLimit(req, "community:post", 10, 60_000);
    const user = await requireAuth(req);
    const parsed = communityPostSchema.parse(await req.json());

    const post = await db.communityPost.create({
      data: {
        authorId: user.id,
        cityId: parsed.cityId,
        localityId: parsed.localityId || null,
        collegeId: parsed.collegeId || null,
        type: parsed.type,
        title: parsed.title,
        body: parsed.body,
        tags: parsed.tags.map((t) => t.toLowerCase()),
        status: "ACTIVE",
      },
      include: {
        author: { select: { id: true, fullName: true, course: true, academicYear: true } },
        locality: { select: { id: true, name: true } },
        college: { select: { id: true, name: true, shortName: true } },
        _count: { select: { comments: true } },
      },
    });

    return jsonOk({ post }, 201);
  } catch (err) {
    return jsonError(err);
  }
}
