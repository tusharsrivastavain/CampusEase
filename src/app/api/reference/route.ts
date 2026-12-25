import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    const cityId = req.nextUrl.searchParams.get("cityId") || undefined;

    const [cities, localities, universities, colleges, subjects] = await Promise.all([
      db.city.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true, state: true, slug: true },
      }),
      db.locality.findMany({
        where: { isActive: true, ...(cityId ? { cityId } : {}) },
        orderBy: { name: "asc" },
        select: { id: true, cityId: true, name: true, slug: true, latitude: true, longitude: true, pincode: true },
      }),
      db.university.findMany({
        orderBy: { name: "asc" },
        select: { id: true, cityId: true, name: true, shortName: true, slug: true },
      }),
      db.college.findMany({
        where: cityId ? { cityId } : undefined,
        orderBy: { name: "asc" },
        select: {
          id: true,
          cityId: true,
          universityId: true,
          name: true,
          shortName: true,
          slug: true,
          address: true,
          latitude: true,
          longitude: true,
        },
      }),
      db.academicSubject.findMany({
        orderBy: [{ semester: "asc" }, { subjectCode: "asc" }],
        select: {
          id: true,
          universityId: true,
          course: true,
          branch: true,
          academicYear: true,
          semester: true,
          subjectCode: true,
          subjectName: true,
        },
      }),
    ]);

    return jsonOk({ cities, localities, universities, colleges, subjects });
  } catch (err) {
    return jsonError(err);
  }
}
