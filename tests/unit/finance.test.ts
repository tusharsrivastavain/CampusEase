import { describe, expect, it } from "vitest";
import { computeMonthlyFinanceSummary } from "@/lib/finance/summary";

describe("Finance summary calculator", () => {
  it("computes totals, remaining budget, savings rate, and threshold alerts accurately", () => {
    const summary = computeMonthlyFinanceSummary({
      year: 2026,
      month: 12,
      now: new Date(2026, 11, 10),
      budgets: [
        { category: "ACCOMMODATION", limitAmount: 7500, alertThreshold: 95 },
        { category: "FOOD", limitAmount: 3000, alertThreshold: 80 },
      ],
      transactions: [
        { type: "INCOME", category: "ALLOWANCE", amount: 15000, date: new Date(2026, 11, 1) },
        { type: "EXPENSE", category: "ACCOMMODATION", amount: 7500, date: new Date(2026, 11, 2) },
        { type: "EXPENSE", category: "FOOD", amount: 2700, date: new Date(2026, 11, 5) },
      ],
    });

    expect(summary.totalIncome).toBe(15000);
    expect(summary.totalSpent).toBe(10200);
    expect(summary.totalBudget).toBe(10500);
    expect(summary.remainingBudget).toBe(300);
    expect(summary.savingsAmount).toBe(4800);
    expect(summary.savingsRate).toBe(32);
    expect(summary.dailyAverage).toBe(1020);
    expect(summary.alerts).toHaveLength(2);
    expect(summary.alerts[0]?.severity).toBe("critical");
    expect(summary.alerts[1]?.severity).toBe("warning");
  });

  it("handles zero transactions cleanly without NaN", () => {
    const summary = computeMonthlyFinanceSummary({
      year: 2026,
      month: 12,
      now: new Date(2026, 11, 1),
      budgets: [],
      transactions: [],
    });
    expect(summary.totalSpent).toBe(0);
    expect(summary.savingsRate).toBe(0);
    expect(summary.dailyAverage).toBe(0);
    expect(summary.alerts).toHaveLength(0);
  });
});
