import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/rbac";
import { z } from "zod";

const toggleSavedSchema = z.object({
  targetType: z.enum(["PROPERTY", "MARKETPLACE_ITEM", "ACADEMIC_RESOURCE"]),
  targetId: z.string().min(1),
});

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const targetType = req.nextUrl.searchParams.get("targetType") as
      | "PROPERTY"
      | "MARKETPLACE_ITEM"
      | "ACADEMIC_RESOURCE"
      | null;
    const saved = await db.savedListing.findMany({
      where: {
        userId: user.id,
        ...(targetType ? { targetType } : {}),
      },
      orderBy: { createdAt: "desc" },
    });
    return jsonOk({ saved });
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json();
    const parsed = toggleSavedSchema.parse(body);

    const existing = await db.savedListing.findUnique({
      where: {
        userId_targetType_targetId: {
          userId: user.id,
          targetType: parsed.targetType,
          targetId: parsed.targetId,
        },
      },
    });

    if (existing) {
      await db.savedListing.delete({ where: { id: existing.id } });
      return jsonOk({ saved: false });
    }

    await db.savedListing.create({
      data: {
        userId: user.id,
        targetType: parsed.targetType,
        targetId: parsed.targetId,
      },
    });
    return jsonOk({ saved: true }, 201);
  } catch (err) {
    return jsonError(err);
  }
}
