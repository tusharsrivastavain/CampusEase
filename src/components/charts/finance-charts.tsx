"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatINR } from "@/lib/utils";

interface BreakdownItem {
  category: string;
  label: string;
  color: string;
  spent: number;
  budget: number;
}

interface TrendItem {
  day: string;
  spent: number;
}

export function FinanceCharts({
  breakdown,
  dailyTrend,
}: {
  breakdown: BreakdownItem[];
  dailyTrend: TrendItem[];
}) {
  const spentOnly = breakdown.filter((b) => b.spent > 0);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Budget vs Actual Spending</CardTitle>
          <CardDescription>Compare each category&apos;s monthly limit against actual spend.</CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {breakdown.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
              Add a budget or expense to visualize comparisons.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdown} margin={{ top: 8, right: 8, left: -12, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10 }}
                  angle={-25}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip formatter={(val: number) => formatINR(val)} />
                <Bar dataKey="budget" name="Budget" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="spent" name="Spent" fill="#4f46e5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Spending Breakdown</CardTitle>
          <CardDescription>Share of monthly expenses by category.</CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {spentOnly.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
              No expenses recorded for this month yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={spentOnly}
                  dataKey="spent"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={2}
                >
                  {spentOnly.map((entry) => (
                    <Cell key={entry.category} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(val: number) => formatINR(val)} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Daily Spending Trend</CardTitle>
          <CardDescription>Day-by-day outflow throughout the selected month.</CardDescription>
        </CardHeader>
        <CardContent className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={dailyTrend} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
              <XAxis dataKey="day" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip formatter={(val: number) => formatINR(val)} labelFormatter={(l) => `Day ${l}`} />
              <Line
                type="monotone"
                dataKey="spent"
                name="Spent"
                stroke="#4f46e5"
                strokeWidth={2}
                dot={{ r: 2.5 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
