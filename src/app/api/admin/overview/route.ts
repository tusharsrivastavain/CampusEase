import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { requireRole } from "@/lib/auth/rbac";

export async function GET(req: NextRequest) {
  try {
    await requireRole(["ADMIN", "MODERATOR"], req);

    const [
      usersCount,
      propertiesCount,
      pendingPropertiesCount,
      marketplaceCount,
      relocationCount,
      resourcesCount,
      pendingResourcesCount,
      openReportsCount,
      communityPostsCount,
    ] = await Promise.all([
      db.profile.count(),
      db.property.count(),
      db.property.count({
        where: { OR: [{ status: "PENDING_REVIEW" }, { verificationStatus: "PENDING" }] },
      }),
      db.marketplaceItem.count(),
      db.relocationPost.count(),
      db.academicResource.count(),
      db.academicResource.count({ where: { verificationStatus: "PENDING" } }),
      db.userReport.count({ where: { status: { in: ["OPEN", "UNDER_REVIEW"] } } }),
      db.communityPost.count(),
    ]);

    return jsonOk({
      stats: {
        usersCount,
        propertiesCount,
        pendingPropertiesCount,
        marketplaceCount,
        relocationCount,
        resourcesCount,
        pendingResourcesCount,
        openReportsCount,
        communityPostsCount,
      },
    });
  } catch (err) {
    return jsonError(err);
  }
}
