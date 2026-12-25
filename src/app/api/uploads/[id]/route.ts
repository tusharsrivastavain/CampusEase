import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { AppError, jsonError } from "@/lib/api-response";
import { readStoredFile } from "@/lib/storage";
import { getCurrentUser } from "@/lib/auth/session";
import { isStaff } from "@/lib/auth/rbac";

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const record = await db.uploadedFile.findUnique({ where: { id } });
    if (!record) throw new AppError("File not found.", 404, "NOT_FOUND");

    if (!record.isPublic) {
      const user = await getCurrentUser(req);
      if (!user || (user.id !== record.ownerId && !isStaff(user))) {
        throw new AppError("Forbidden.", 403, "FORBIDDEN");
      }
    }

    const buffer = await readStoredFile(record.storageKey, record.provider);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": record.mimeType,
        "Content-Length": String(buffer.length),
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition":
          record.mimeType === "application/pdf"
            ? `attachment; filename="${record.originalName}"`
            : `inline; filename="${record.originalName}"`,
        "Cache-Control": record.isPublic ? "public, max-age=86400" : "private, max-age=300",
      },
    });
  } catch (err) {
    return jsonError(err);
  }
}
