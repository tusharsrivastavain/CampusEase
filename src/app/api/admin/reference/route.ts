import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { requireRole } from "@/lib/auth/rbac";
import { z } from "zod";
import { slugify } from "@/lib/utils";
import { logAudit } from "@/lib/security/audit";

const refSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("city"),
    name: z.string().trim().min(2).max(80),
    state: z.string().trim().min(2).max(80),
  }),
  z.object({
    kind: z.literal("locality"),
    cityId: z.string().min(1),
    name: z.string().trim().min(2).max(80),
    pincode: z.string().trim().max(10).optional(),
  }),
]);

export async function POST(req: NextRequest) {
  try {
    const actor = await requireRole(["ADMIN"], req);
    const parsed = refSchema.parse(await req.json());

    if (parsed.kind === "city") {
      const city = await db.city.create({
        data: {
          name: parsed.name,
          state: parsed.state,
          slug: slugify(parsed.name),
        },
      });
      await logAudit({
        actorId: actor.id,
        action: "ADMIN_CITY_CREATED",
        entityType: "CITY",
        entityId: city.id,
      });
      return jsonOk({ city }, 201);
    }

    const locality = await db.locality.create({
      data: {
        cityId: parsed.cityId,
        name: parsed.name,
        slug: slugify(parsed.name),
        pincode: parsed.pincode || null,
      },
    });
    await logAudit({
      actorId: actor.id,
      action: "ADMIN_LOCALITY_CREATED",
      entityType: "LOCALITY",
      entityId: locality.id,
    });
    return jsonOk({ locality }, 201);
  } catch (err) {
    return jsonError(err);
  }
}
