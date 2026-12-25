import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { jsonError, jsonOk, parsePagination } from "@/lib/api-response";
import { getCurrentUser } from "@/lib/auth/session";
import { isStaff, requireRole } from "@/lib/auth/rbac";
import { propertySchema } from "@/lib/validators/listings";
import { enforceRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { logAudit } from "@/lib/security/audit";
import { sanitizeExternalUrl } from "@/lib/security/sanitize";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const { page, limit, skip } = parsePagination(sp, 12, 48);
    const user = await getCurrentUser(req);

    const mine = sp.get("mine") === "true";
    const where: Prisma.PropertyWhereInput = {};

    if (mine && user) {
      where.ownerId = user.id;
    } else if (!isStaff(user) || sp.get("scope") !== "all") {
      where.status = "ACTIVE";
    }

    const q = sp.get("q")?.trim();
    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { address: { contains: q, mode: "insensitive" } },
      ];
    }

    const cityId = sp.get("cityId");
    if (cityId) where.cityId = cityId;

    const localityId = sp.get("localityId");
    if (localityId) where.localityId = localityId;

    const nearestCollegeId = sp.get("collegeId");
    if (nearestCollegeId) where.nearestCollegeId = nearestCollegeId;

    const type = sp.get("type");
    if (type) where.accommodationType = type as Prisma.EnumAccommodationTypeFilter;

    const gender = sp.get("gender");
    if (gender) where.genderPreference = gender as Prisma.EnumGenderPreferenceFilter;

    const furnishing = sp.get("furnishing");
    if (furnishing) where.furnishing = furnishing as Prisma.EnumFurnishingStatusFilter;

    if (sp.get("food") === "true") where.foodAvailable = true;
    if (sp.get("wifi") === "true") where.wifiAvailable = true;
    if (sp.get("verified") === "true") where.verificationStatus = "VERIFIED";
    if (sp.get("zeroBrokerage") === "true") where.brokerageAmount = 0;

    const minRent = Number(sp.get("minRent"));
    const maxRent = Number(sp.get("maxRent"));
    if (Number.isFinite(minRent) && minRent > 0) {
      where.monthlyRent = { ...(where.monthlyRent as object), gte: minRent };
    }
    if (Number.isFinite(maxRent) && maxRent > 0) {
      where.monthlyRent = { ...(where.monthlyRent as object), lte: maxRent };
    }

    const maxDeposit = Number(sp.get("maxDeposit"));
    if (Number.isFinite(maxDeposit) && maxDeposit >= 0 && sp.get("maxDeposit")) {
      where.securityDeposit = { lte: maxDeposit };
    }

    const sharing = Number(sp.get("sharing"));
    if (Number.isFinite(sharing) && sharing >= 1) {
      where.sharingCapacity = sharing;
    }

    const sort = sp.get("sort") || "newest";
    const orderBy: Prisma.PropertyOrderByWithRelationInput =
      sort === "rent_asc"
        ? { monthlyRent: "asc" }
        : sort === "rent_desc"
          ? { monthlyRent: "desc" }
          : sort === "distance"
            ? { distanceToCollegeKm: "asc" }
            : { createdAt: "desc" };

    const [items, total] = await Promise.all([
      db.property.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          city: { select: { id: true, name: true } },
          locality: { select: { id: true, name: true, latitude: true, longitude: true } },
          nearestCollege: { select: { id: true, name: true, shortName: true } },
          owner: { select: { id: true, fullName: true, ownerVerified: true } },
          images: { orderBy: { sortOrder: "asc" }, take: 3 },
          amenities: { select: { name: true } },
          _count: { select: { reviews: true, enquiries: true } },
        },
      }),
      db.property.count({ where }),
    ]);

    return jsonOk({
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, "properties:create", 20, 60_000);
    const user = await requireRole(["PROPERTY_OWNER", "ADMIN"], req);
    const body = await req.json();
    const parsed = propertySchema.parse(body);

    const safeImages = parsed.imageUrls
      .map((u) => sanitizeExternalUrl(u))
      .filter((u): u is string => Boolean(u));

    // Never allow client to self-verify a property listing
    const property = await db.property.create({
      data: {
        ownerId: user.id,
        cityId: parsed.cityId,
        localityId: parsed.localityId,
        nearestCollegeId: parsed.nearestCollegeId || null,
        distanceToCollegeKm: parsed.distanceToCollegeKm ?? null,
        title: parsed.title,
        description: parsed.description,
        accommodationType: parsed.accommodationType,
        address: parsed.address,
        latitude: parsed.latitude ?? null,
        longitude: parsed.longitude ?? null,
        monthlyRent: parsed.monthlyRent,
        securityDeposit: parsed.securityDeposit,
        brokerageAmount: parsed.brokerageAmount,
        brokerageNote: parsed.brokerageNote || null,
        electricityCharges: parsed.electricityCharges,
        genderPreference: parsed.genderPreference,
        furnishing: parsed.furnishing,
        foodAvailable: parsed.foodAvailable,
        wifiAvailable: parsed.wifiAvailable,
        sharingCapacity: parsed.sharingCapacity,
        availableFrom: parsed.availableFrom,
        contactPhone: parsed.contactPhone || user.phone || null,
        status: isStaff(user) ? "ACTIVE" : "PENDING_REVIEW",
        verificationStatus: "UNVERIFIED",
        amenities: {
          create: Array.from(new Set(parsed.amenities)).map((name) => ({ name })),
        },
        images: {
          create: safeImages.map((url, idx) => ({ url, sortOrder: idx })),
        },
      },
      include: {
        locality: { select: { name: true } },
        images: true,
        amenities: true,
      },
    });

    await logAudit({
      actorId: user.id,
      action: "PROPERTY_CREATED",
      entityType: "PROPERTY",
      entityId: property.id,
      ipAddress: getClientIp(req),
    });

    return jsonOk({ property }, 201);
  } catch (err) {
    return jsonError(err);
  }
}
