import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { AppError, jsonError, jsonOk } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/rbac";
import { z } from "zod";

const ratingSchema = z.object({ rating: z.coerce.number().int().min(1).max(5) });

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth(req);
    const { id } = await ctx.params;
    const resource = await db.academicResource.findUnique({ where: { id } });
    if (!resource || resource.verificationStatus !== "VERIFIED") {
      throw new AppError("Resource not found.", 404, "NOT_FOUND");
    }
    const parsed = ratingSchema.parse(await req.json());
    await db.resourceRating.upsert({
      where: { resourceId_userId: { resourceId: id, userId: user.id } },
      update: { rating: parsed.rating },
      create: { resourceId: id, userId: user.id, rating: parsed.rating },
    });
    const agg = await db.resourceRating.aggregate({
      where: { resourceId: id },
      _avg: { rating: true },
      _count: { rating: true },
    });
    return jsonOk({
      avgRating: agg._avg.rating ? Number(agg._avg.rating.toFixed(1)) : null,
      ratingsCount: agg._count.rating,
    });
  } catch (err) {
    return jsonError(err);
  }
}
