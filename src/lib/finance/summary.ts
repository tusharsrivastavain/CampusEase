import { ExpenseCategory, TransactionType } from "@prisma/client";
import { EXPENSE_CATEGORIES } from "@/lib/constants";

export interface SimpleTransaction {
  type: TransactionType;
  category: ExpenseCategory;
  amount: number;
  date: Date;
}

export interface SimpleBudget {
  category: ExpenseCategory;
  limitAmount: number;
  alertThreshold: number;
}

export interface FinanceAlert {
  category: ExpenseCategory;
  spent: number;
  limit: number;
  percentUsed: number;
  severity: "warning" | "critical";
  message: string;
}

export interface CategoryBreakdownItem {
  category: ExpenseCategory;
  label: string;
  color: string;
  spent: number;
  budget: number;
  remaining: number;
  percentUsed: number;
}

export function computeMonthlyFinanceSummary(params: {
  transactions: SimpleTransaction[];
  budgets: SimpleBudget[];
  year: number;
  month: number;
  now?: Date;
}) {
  const { transactions, budgets, year, month } = params;
  const now = params.now ?? new Date();

  let totalIncome = 0;
  let totalSpent = 0;
  const spentByCategory = new Map<ExpenseCategory, number>();
  const dailyMap = new Map<number, number>();

  for (const tx of transactions) {
    if (tx.type === "INCOME") {
      totalIncome += tx.amount;
    } else {
      totalSpent += tx.amount;
      spentByCategory.set(tx.category, (spentByCategory.get(tx.category) ?? 0) + tx.amount);
      const day = tx.date.getDate();
      dailyMap.set(day, (dailyMap.get(day) ?? 0) + tx.amount);
    }
  }

  const budgetByCategory = new Map<ExpenseCategory, SimpleBudget>();
  let totalBudget = 0;
  for (const b of budgets) {
    budgetByCategory.set(b.category, b);
    totalBudget += b.limitAmount;
  }

  const daysInMonth = new Date(year, month, 0).getDate();
  const isCurrentMonth = now.getFullYear() === year && now.getMonth() + 1 === month;
  const elapsedDays = isCurrentMonth ? Math.max(1, now.getDate()) : daysInMonth;
  const dailyAverage = Math.round(totalSpent / elapsedDays);

  const remainingBudget = totalBudget > 0 ? totalBudget - totalSpent : totalIncome - totalSpent;
  const savingsAmount = totalIncome - totalSpent;
  const savingsRate =
    totalIncome > 0 ? Math.round(((totalIncome - totalSpent) / totalIncome) * 100) : 0;

  const alerts: FinanceAlert[] = [];
  const breakdown: CategoryBreakdownItem[] = EXPENSE_CATEGORIES.map((meta) => {
    const spent = spentByCategory.get(meta.value as ExpenseCategory) ?? 0;
    const budgetObj = budgetByCategory.get(meta.value as ExpenseCategory);
    const budget = budgetObj?.limitAmount ?? 0;
    const percentUsed = budget > 0 ? Math.round((spent / budget) * 100) : 0;

    if (budget > 0 && percentUsed >= (budgetObj?.alertThreshold ?? 80)) {
      const severity = percentUsed >= 100 ? "critical" : "warning";
      alerts.push({
        category: meta.value as ExpenseCategory,
        spent,
        limit: budget,
        percentUsed,
        severity,
        message:
          severity === "critical"
            ? `${meta.label} budget exceeded (${percentUsed}% used).`
            : `${meta.label} reached ${percentUsed}% of your monthly limit.`,
      });
    }

    return {
      category: meta.value as ExpenseCategory,
      label: meta.label,
      color: meta.color,
      spent,
      budget,
      remaining: Math.max(0, budget - spent),
      percentUsed,
    };
  }).filter((item) => item.spent > 0 || item.budget > 0);

  const dailyTrend = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    return {
      day: String(day),
      spent: dailyMap.get(day) ?? 0,
    };
  });

  return {
    totalIncome,
    totalSpent,
    totalBudget,
    remainingBudget,
    savingsAmount,
    savingsRate,
    dailyAverage,
    elapsedDays,
    daysInMonth,
    alerts: alerts.sort((a, b) => b.percentUsed - a.percentUsed),
    breakdown,
    dailyTrend,
  };
}
