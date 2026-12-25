import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/rbac";
import { computeMonthlyFinanceSummary } from "@/lib/finance/summary";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const now = new Date();
    const yearRaw = Number(req.nextUrl.searchParams.get("year") ?? now.getFullYear());
    const monthRaw = Number(req.nextUrl.searchParams.get("month") ?? now.getMonth() + 1);
    const year = Number.isFinite(yearRaw) && yearRaw >= 2020 ? yearRaw : now.getFullYear();
    const month =
      Number.isFinite(monthRaw) && monthRaw >= 1 && monthRaw <= 12
        ? monthRaw
        : now.getMonth() + 1;

    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 1);

    const [transactions, budgets] = await Promise.all([
      db.expense.findMany({
        where: { userId: user.id, date: { gte: start, lt: end } },
        orderBy: { date: "desc" },
      }),
      db.budget.findMany({
        where: { userId: user.id, year, month },
        orderBy: { category: "asc" },
      }),
    ]);

    const summary = computeMonthlyFinanceSummary({
      transactions,
      budgets,
      year,
      month,
      now,
    });

    return jsonOk({ year, month, summary, budgets, transactions });
  } catch (err) {
    return jsonError(err);
  }
}
