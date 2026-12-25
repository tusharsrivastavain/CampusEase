import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/rbac";
import { z } from "zod";

const patchSchema = z.object({
  id: z.string().optional(),
  markAll: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const items = await db.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 40,
    });
    const unreadCount = items.filter((i) => !i.isRead).length;
    return jsonOk({ items, unreadCount });
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const parsed = patchSchema.parse(await req.json());
    if (parsed.markAll) {
      await db.notification.updateMany({
        where: { userId: user.id, isRead: false },
        data: { isRead: true },
      });
    } else if (parsed.id) {
      await db.notification.updateMany({
        where: { id: parsed.id, userId: user.id },
        data: { isRead: true },
      });
    }
    return jsonOk({ updated: true });
  } catch (err) {
    return jsonError(err);
  }
}
