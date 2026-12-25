import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { AppError, jsonError, jsonOk } from "@/lib/api-response";
import { requireAuth, isStaff } from "@/lib/auth/rbac";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const post = await db.communityPost.findUnique({
      where: { id },
      include: {
        author: { select: { id: true, fullName: true, course: true, academicYear: true } },
        city: { select: { name: true } },
        locality: { select: { name: true } },
        college: { select: { name: true, shortName: true } },
        comments: {
          where: { status: "ACTIVE" },
          orderBy: { createdAt: "asc" },
          include: { author: { select: { id: true, fullName: true, course: true, academicYear: true } } },
        },
      },
    });
    if (!post || post.status !== "ACTIVE") {
      throw new AppError("Discussion not found.", 404, "NOT_FOUND");
    }
    return jsonOk({ post });
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  // Upvote action
  try {
    await requireAuth(req);
    const { id } = await ctx.params;
    const updated = await db.communityPost.update({
      where: { id },
      data: { upvotes: { increment: 1 } },
      select: { id: true, upvotes: true },
    });
    return jsonOk({ post: updated });
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth(req);
    const { id } = await ctx.params;
    const existing = await db.communityPost.findUnique({ where: { id } });
    if (!existing) throw new AppError("Discussion not found.", 404, "NOT_FOUND");
    if (existing.authorId !== user.id && !isStaff(user)) {
      throw new AppError("Forbidden.", 403, "FORBIDDEN");
    }
    await db.communityPost.update({ where: { id }, data: { status: "REMOVED" } });
    return jsonOk({ removed: true });
  } catch (err) {
    return jsonError(err);
  }
}
