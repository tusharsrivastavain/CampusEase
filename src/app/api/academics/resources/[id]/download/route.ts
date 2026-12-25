import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { AppError, jsonError } from "@/lib/api-response";

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const resource = await db.academicResource.findUnique({ where: { id } });
    if (!resource || resource.verificationStatus !== "VERIFIED") {
      throw new AppError("Resource not found or awaiting approval.", 404, "NOT_FOUND");
    }

    await db.academicResource.update({
      where: { id },
      data: { downloadsCount: { increment: 1 } },
    });

    const redirectUrl = resource.fileUrl.startsWith("/")
      ? new URL(resource.fileUrl, req.url).toString()
      : resource.fileUrl;
    return NextResponse.redirect(redirectUrl);
  } catch (err) {
    return jsonError(err);
  }
}
