import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/rbac";
import { budgetSchema } from "@/lib/validators/modules";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const now = new Date();
    const year = Number(req.nextUrl.searchParams.get("year") ?? now.getFullYear());
    const month = Number(req.nextUrl.searchParams.get("month") ?? now.getMonth() + 1);
    const budgets = await db.budget.findMany({
      where: { userId: user.id, year, month },
      orderBy: { category: "asc" },
    });
    return jsonOk({ budgets });
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json();
    const parsed = budgetSchema.parse(body);

    const budget = await db.budget.upsert({
      where: {
        userId_year_month_category: {
          userId: user.id,
          year: parsed.year,
          month: parsed.month,
          category: parsed.category,
        },
      },
      update: {
        limitAmount: parsed.limitAmount,
        alertThreshold: parsed.alertThreshold,
      },
      create: {
        userId: user.id,
        year: parsed.year,
        month: parsed.month,
        category: parsed.category,
        limitAmount: parsed.limitAmount,
        alertThreshold: parsed.alertThreshold,
      },
    });

    return jsonOk({ budget }, 201);
  } catch (err) {
    return jsonError(err);
  }
}
