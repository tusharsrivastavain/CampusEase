import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/rbac";
import { expenseSchema } from "@/lib/validators/modules";
import { enforceRateLimit } from "@/lib/security/rate-limit";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const expenses = await db.expense.findMany({
      where: { userId: user.id },
      orderBy: { date: "desc" },
      take: 100,
    });
    return jsonOk({ expenses });
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, "finance:expense", 60, 60_000);
    const user = await requireAuth(req);
    const body = await req.json();
    const parsed = expenseSchema.parse(body);

    const expense = await db.expense.create({
      data: {
        userId: user.id,
        type: parsed.type,
        category: parsed.category,
        amount: parsed.amount,
        description: parsed.description,
        merchant: parsed.merchant || null,
        date: parsed.date,
      },
    });

    // Trigger budget alert notification if this expense pushes category over threshold
    if (parsed.type === "EXPENSE") {
      const year = parsed.date.getFullYear();
      const month = parsed.date.getMonth() + 1;
      const budget = await db.budget.findUnique({
        where: {
          userId_year_month_category: {
            userId: user.id,
            year,
            month,
            category: parsed.category,
          },
        },
      });
      if (budget) {
        const start = new Date(year, month - 1, 1);
        const end = new Date(year, month, 1);
        const agg = await db.expense.aggregate({
          where: {
            userId: user.id,
            type: "EXPENSE",
            category: parsed.category,
            date: { gte: start, lt: end },
          },
          _sum: { amount: true },
        });
        const total = agg._sum.amount ?? 0;
        const pct = Math.round((total / budget.limitAmount) * 100);
        if (pct >= budget.alertThreshold) {
          await db.notification.create({
            data: {
              userId: user.id,
              type: "BUDGET_ALERT",
              title: pct >= 100 ? `Budget exceeded: ${parsed.category}` : `Budget warning: ${parsed.category}`,
              body: `You have spent ₹${total} of your ₹${budget.limitAmount} limit (${pct}%).`,
              link: "/finance",
            },
          });
        }
      }
    }

    return jsonOk({ expense }, 201);
  } catch (err) {
    return jsonError(err);
  }
}
