import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { jsonError, jsonOk, parsePagination } from "@/lib/api-response";
import { getCurrentUser } from "@/lib/auth/session";
import { isStaff, requireAuth } from "@/lib/auth/rbac";
import { academicResourceSchema } from "@/lib/validators/modules";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { sanitizeExternalUrl } from "@/lib/security/sanitize";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const { page, limit, skip } = parsePagination(sp, 15, 50);
    const user = await getCurrentUser(req);

    const mine = sp.get("mine") === "true";
    const where: Prisma.AcademicResourceWhereInput = {};

    if (mine && user) {
      where.uploaderId = user.id;
    } else if (!isStaff(user) || sp.get("scope") !== "all") {
      where.verificationStatus = "VERIFIED";
    }

    const q = sp.get("q")?.trim();
    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { subject: { subjectName: { contains: q, mode: "insensitive" } } },
        { subject: { subjectCode: { contains: q, mode: "insensitive" } } },
      ];
    }

    const resourceType = sp.get("type");
    if (resourceType) {
      where.resourceType = resourceType as Prisma.EnumAcademicResourceTypeFilter;
    }

    const subjectFilter: Prisma.AcademicSubjectWhereInput = {};

    const course = sp.get("course")?.trim();
    if (course) subjectFilter.course = { equals: course, mode: "insensitive" };

    const branch = sp.get("branch")?.trim();
    if (branch) subjectFilter.branch = { equals: branch, mode: "insensitive" };

    const academicYear = Number(sp.get("academicYear"));
    if (Number.isFinite(academicYear) && academicYear >= 1 && academicYear <= 5) {
      subjectFilter.academicYear = academicYear;
    }

    const semester = Number(sp.get("semester"));
    if (Number.isFinite(semester) && semester >= 1 && semester <= 8) {
      subjectFilter.semester = semester;
    }

    const universityId = sp.get("universityId");
    if (universityId) subjectFilter.universityId = universityId;

    if (Object.keys(subjectFilter).length > 0) {
      where.subject = subjectFilter;
    }

    const [items, total] = await Promise.all([
      db.academicResource.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          subject: {
            include: { university: { select: { id: true, name: true, shortName: true } } },
          },
          college: { select: { id: true, name: true, shortName: true } },
          uploader: { select: { id: true, fullName: true } },
          ratings: { select: { rating: true } },
        },
      }),
      db.academicResource.count({ where }),
    ]);

    const enriched = items.map((item) => {
      const avgRating =
        item.ratings.length > 0
          ? Number(
              (item.ratings.reduce((acc, r) => acc + r.rating, 0) / item.ratings.length).toFixed(1)
            )
          : null;
      return { ...item, avgRating, ratingsCount: item.ratings.length, ratings: undefined };
    });

    return jsonOk({
      items: enriched,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, "academics:upload", 15, 60_000);
    const user = await requireAuth(req);
    const body = await req.json();
    const parsed = academicResourceSchema.parse(body);

    const safeFileUrl = sanitizeExternalUrl(parsed.fileUrl);
    if (!safeFileUrl) {
      return jsonError(new Error("Invalid file URL."));
    }

    // All user-uploaded academic materials start PENDING until admin/moderator approval
    const resource = await db.academicResource.create({
      data: {
        subjectId: parsed.subjectId,
        collegeId: parsed.collegeId || null,
        uploaderId: user.id,
        title: parsed.title,
        description: parsed.description || null,
        resourceType: parsed.resourceType,
        examYear: parsed.examYear ?? null,
        fileUrl: safeFileUrl,
        fileSizeBytes: parsed.fileSizeBytes,
        copyrightAttested: parsed.copyrightAttested,
        verificationStatus: "PENDING",
      },
    });

    return jsonOk({ resource }, 201);
  } catch (err) {
    return jsonError(err);
  }
}
