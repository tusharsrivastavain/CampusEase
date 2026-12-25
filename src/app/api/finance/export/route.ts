import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { jsonError } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/rbac";
import { sanitizeCsvCell } from "@/lib/security/sanitize";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const now = new Date();
    const year = Number(req.nextUrl.searchParams.get("year") ?? now.getFullYear());
    const month = Number(req.nextUrl.searchParams.get("month") ?? now.getMonth() + 1);

    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 1);

    const transactions = await db.expense.findMany({
      where: { userId: user.id, date: { gte: start, lt: end } },
      orderBy: { date: "asc" },
    });

    const header = ["Date", "Type", "Category", "Description", "Merchant", "Amount (INR)"].join(",");
    const rows = transactions.map((tx) =>
      [
        sanitizeCsvCell(tx.date.toISOString().slice(0, 10)),
        sanitizeCsvCell(tx.type),
        sanitizeCsvCell(tx.category),
        sanitizeCsvCell(tx.description),
        sanitizeCsvCell(tx.merchant ?? ""),
        sanitizeCsvCell(tx.amount),
      ].join(",")
    );

    const csv = [header, ...rows].join("\n");
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="campusease-finance-${year}-${String(month).padStart(2, "0")}.csv"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    return jsonError(err);
  }
}
