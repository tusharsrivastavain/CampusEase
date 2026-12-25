"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  Download,
  Plus,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/feedback";
import { FinanceCharts } from "@/components/charts/finance-charts";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/constants";
import { formatEnumLabel, formatINR, formatShortDate } from "@/lib/utils";

interface TxItem {
  id: string;
  type: "EXPENSE" | "INCOME";
  category: string;
  amount: number;
  description: string;
  merchant: string | null;
  date: string;
}

interface SummaryPayload {
  year: number;
  month: number;
  summary: {
    totalIncome: number;
    totalSpent: number;
    totalBudget: number;
    remainingBudget: number;
    savingsAmount: number;
    savingsRate: number;
    dailyAverage: number;
    alerts: { category: string; message: string; severity: string; percentUsed: number }[];
    breakdown: {
      category: string;
      label: string;
      color: string;
      spent: number;
      budget: number;
      remaining: number;
      percentUsed: number;
    }[];
    dailyTrend: { day: string; spent: number }[];
  };
  transactions: TxItem[];
}

export default function FinancePage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [data, setData] = useState<SummaryPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const [txOpen, setTxOpen] = useState(false);
  const [budgetOpen, setBudgetOpen] = useState(false);

  // Transaction form
  const [txType, setTxType] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const [txCat, setTxCat] = useState("FOOD");
  const [txAmount, setTxAmount] = useState("");
  const [txDesc, setTxDesc] = useState("");
  const [txMerchant, setTxMerchant] = useState("");
  const [txDate, setTxDate] = useState(now.toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  // Budget form
  const [bCat, setBCat] = useState("FOOD");
  const [bLimit, setBLimit] = useState("3500");
  const [bThreshold, setBThreshold] = useState("80");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/finance/summary?year=${year}&month=${month}`);
      const json = await res.json();
      if (json.ok) setData(json.data);
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveTransaction(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/finance/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: txType,
          category: txCat,
          amount: Number(txAmount),
          description: txDesc,
          merchant: txMerchant || null,
          date: txDate,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || "Could not add transaction.");
        return;
      }
      toast.success("Transaction saved.");
      setTxOpen(false);
      setTxAmount("");
      setTxDesc("");
      setTxMerchant("");
      load();
    } finally {
      setSaving(false);
    }
  }

  async function saveBudget(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/finance/budgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          year,
          month,
          category: bCat,
          limitAmount: Number(bLimit),
          alertThreshold: Number(bThreshold),
        }),
      });
      if (!res.ok) {
        toast.error("Could not save budget.");
        return;
      }
      toast.success("Monthly budget limit updated.");
      setBudgetOpen(false);
      load();
    } finally {
      setSaving(false);
    }
  }

  async function deleteTx(id: string) {
    const res = await fetch(`/api/finance/expenses/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Transaction deleted.");
      load();
    }
  }

  const monthName = new Date(year, month - 1, 1).toLocaleString("en-IN", { month: "long" });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Student Finance & Budget Manager</h1>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Manual entry mode — CampusEase never requests banking passwords, UPI PINs, or OTPs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Select month"
            value={String(month)}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="w-32"
          >
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={String(i + 1)}>
                {new Date(2026, i, 1).toLocaleString("en-IN", { month: "long" })}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Select year"
            value={String(year)}
            onChange={(e) => setYear(Number(e.target.value))}
            className="w-24"
          >
            {[2025, 2026, 2027].map((y) => (
              <option key={y} value={String(y)}>{y}</option>
            ))}
          </Select>
          <a href={`/api/finance/export?year=${year}&month=${month}`}>
            <Button variant="outline" size="sm" className="gap-1.5">
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
          </a>
          <Button variant="outline" size="sm" onClick={() => setBudgetOpen(true)}>
            Set Budget
          </Button>
          <Button size="sm" onClick={() => setTxOpen(true)} className="gap-1.5">
            <Plus className="h-3.5 w-3.5" /> Add Entry
          </Button>
        </div>
      </div>

      {loading || !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
      ) : (
        <>
          {/* Alerts */}
          {data.summary.alerts.length > 0 && (
            <div className="space-y-2">
              {data.summary.alerts.map((a) => (
                <div
                  key={a.category}
                  className={`flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-xs ${
                    a.severity === "critical"
                      ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400"
                      : "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                  }`}
                >
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{a.message}</span>
                </div>
              ))}
            </div>
          )}

          {/* KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Total Income ({monthName})</CardDescription>
                <CardTitle className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  {formatINR(data.summary.totalIncome)}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Allowance, scholarships & part-time
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Total Spent</CardDescription>
                <CardTitle className="text-2xl font-bold">
                  {formatINR(data.summary.totalSpent)}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Daily average: {formatINR(data.summary.dailyAverage)}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Remaining Balance</CardDescription>
                <CardTitle className="text-2xl font-bold text-primary">
                  {formatINR(data.summary.remainingBudget)}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                {data.summary.totalBudget > 0
                  ? `vs ${formatINR(data.summary.totalBudget)} budgeted`
                  : "Set category budgets to track limits"}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1">
                  <TrendingUp className="h-3.5 w-3.5" /> Savings Rate
                </CardDescription>
                <CardTitle className="text-2xl font-bold">{data.summary.savingsRate}%</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Net savings: {formatINR(data.summary.savingsAmount)}
              </CardContent>
            </Card>
          </div>

          <FinanceCharts breakdown={data.summary.breakdown} dailyTrend={data.summary.dailyTrend} />

          {/* History Table */}
          <Card>
            <CardHeader>
              <CardTitle>Transaction History</CardTitle>
              <CardDescription>
                {data.transactions.length} entries in {monthName} {year}
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {data.transactions.length === 0 ? (
                <div className="flex flex-col items-center py-8 text-center text-xs text-muted-foreground">
                  <Wallet className="mb-2 h-6 w-6" />
                  No expenses or income logged yet this month.
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground">
                      <th className="py-2.5 pr-4 font-medium">Date</th>
                      <th className="py-2.5 pr-4 font-medium">Description</th>
                      <th className="py-2.5 pr-4 font-medium">Category</th>
                      <th className="py-2.5 pr-4 font-medium text-right">Amount</th>
                      <th className="py-2.5 text-right font-medium" />
                    </tr>
                  </thead>
                  <tbody>
                    {data.transactions.map((tx) => (
                      <tr key={tx.id} className="border-b border-border/60 last:border-0">
                        <td className="py-2.5 pr-4 text-muted-foreground whitespace-nowrap">
                          {formatShortDate(tx.date)}
                        </td>
                        <td className="py-2.5 pr-4">
                          <p className="font-medium">{tx.description}</p>
                          {tx.merchant && (
                            <p className="text-[11px] text-muted-foreground">{tx.merchant}</p>
                          )}
                        </td>
                        <td className="py-2.5 pr-4">
                          <Badge variant={tx.type === "INCOME" ? "success" : "secondary"}>
                            {formatEnumLabel(tx.category)}
                          </Badge>
                        </td>
                        <td
                          className={`py-2.5 pr-4 text-right font-semibold whitespace-nowrap ${
                            tx.type === "INCOME"
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-foreground"
                          }`}
                        >
                          {tx.type === "INCOME" ? "+" : "-"}
                          {formatINR(tx.amount)}
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => deleteTx(tx.id)}
                            aria-label="Delete transaction"
                            className="rounded-md p-1 text-muted-foreground hover:bg-secondary hover:text-destructive cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* Add Transaction Dialog */}
      <Dialog open={txOpen} onOpenChange={setTxOpen} title="Add Transaction">
        <form onSubmit={saveTransaction} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Type</Label>
              <Select
                value={txType}
                onChange={(e) => {
                  const next = e.target.value as "EXPENSE" | "INCOME";
                  setTxType(next);
                  setTxCat(next === "INCOME" ? "ALLOWANCE" : "FOOD");
                }}
              >
                <option value="EXPENSE">Expense</option>
                <option value="INCOME">Income</option>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Category</Label>
              <Select value={txCat} onChange={(e) => setTxCat(e.target.value)}>
                {(txType === "INCOME" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Amount (₹)</Label>
              <Input type="number" required min={1} value={txAmount} onChange={(e) => setTxAmount(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Date</Label>
              <Input type="date" required value={txDate} onChange={(e) => setTxDate(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1">
            <Label>Description</Label>
            <Input required value={txDesc} onChange={(e) => setTxDesc(e.target.value)} placeholder="e.g., Mess lunch, metro recharge, DSA printouts" />
          </div>
          <div className="space-y-1">
            <Label>Merchant / Note (optional)</Label>
            <Input value={txMerchant} onChange={(e) => setTxMerchant(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setTxOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={saving}>Save Entry</Button>
          </div>
        </form>
      </Dialog>

      {/* Set Budget Dialog */}
      <Dialog
        open={budgetOpen}
        onOpenChange={setBudgetOpen}
        title={`Set Monthly Budget (${monthName} ${year})`}
      >
        <form onSubmit={saveBudget} className="space-y-4">
          <div className="space-y-1">
            <Label>Category</Label>
            <Select value={bCat} onChange={(e) => setBCat(e.target.value)}>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Monthly Limit (₹)</Label>
              <Input type="number" required min={100} value={bLimit} onChange={(e) => setBLimit(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Alert at (%)</Label>
              <Input type="number" required min={10} max={100} value={bThreshold} onChange={(e) => setBThreshold(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setBudgetOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={saving}>Save Budget</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
