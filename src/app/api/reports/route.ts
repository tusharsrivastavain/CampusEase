import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/rbac";
import { reportSchema } from "@/lib/validators/modules";
import { enforceRateLimit } from "@/lib/security/rate-limit";

export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, "reports:create", 15, 60_000);
    const user = await requireAuth(req);
    const parsed = reportSchema.parse(await req.json());

    const report = await db.userReport.create({
      data: {
        reporterId: user.id,
        targetType: parsed.targetType,
        targetId: parsed.targetId,
        reason: parsed.reason,
        details: parsed.details || null,
        status: "OPEN",
      },
    });

    return jsonOk({ report }, 201);
  } catch (err) {
    return jsonError(err);
  }
}
