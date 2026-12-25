import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { AppError, jsonError, jsonOk } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/rbac";

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth(req);
    const { id } = await ctx.params;
    const existing = await db.expense.findUnique({ where: { id } });
    if (!existing || existing.userId !== user.id) {
      throw new AppError("Transaction not found.", 404, "NOT_FOUND");
    }
    await db.expense.delete({ where: { id } });
    return jsonOk({ deleted: true });
  } catch (err) {
    return jsonError(err);
  }
}
