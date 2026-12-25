import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { requireRole } from "@/lib/auth/rbac";
import { academicAnnouncementSchema } from "@/lib/validators/modules";

export async function GET() {
  try {
    const items = await db.academicAnnouncement.findMany({
      orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
      take: 20,
      include: {
        university: { select: { name: true, shortName: true } },
        college: { select: { name: true, shortName: true } },
        author: { select: { fullName: true } },
      },
    });
    return jsonOk({ items });
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole(["ADMIN", "MODERATOR"], req);
    const parsed = academicAnnouncementSchema.parse(await req.json());
    const item = await db.academicAnnouncement.create({
      data: {
        universityId: parsed.universityId,
        collegeId: parsed.collegeId || null,
        authorId: user.id,
        title: parsed.title,
        content: parsed.content,
        category: parsed.category,
        isPinned: parsed.isPinned,
      },
    });
    return jsonOk({ item }, 201);
  } catch (err) {
    return jsonError(err);
  }
}
