import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { AppError, jsonError, jsonOk } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/rbac";
import { communityCommentSchema } from "@/lib/validators/modules";
import { enforceRateLimit } from "@/lib/security/rate-limit";

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    enforceRateLimit(req, "community:comment", 25, 60_000);
    const user = await requireAuth(req);
    const { id } = await ctx.params;
    const post = await db.communityPost.findUnique({ where: { id } });
    if (!post || post.status !== "ACTIVE") {
      throw new AppError("Discussion not found.", 404, "NOT_FOUND");
    }
    const parsed = communityCommentSchema.parse(await req.json());
    const comment = await db.communityComment.create({
      data: {
        postId: id,
        authorId: user.id,
        body: parsed.body,
        status: "ACTIVE",
      },
      include: {
        author: { select: { id: true, fullName: true, course: true, academicYear: true } },
      },
    });
    return jsonOk({ comment }, 201);
  } catch (err) {
    return jsonError(err);
  }
}
