import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Building2,
  MessageSquare,
  ShoppingBag,
  TrendingDown,
  Truck,
  Wallet,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatINR, formatRelativeTime } from "@/lib/utils";
import { computeMonthlyFinanceSummary } from "@/lib/finance/summary";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const startOfMonth = new Date(year, month - 1, 1);
  const endOfMonth = new Date(year, month, 1);

  const [
    transactions,
    budgets,
    savedCount,
    unreadNotifications,
    recentProperties,
    recentItems,
    announcements,
  ] = await Promise.all([
    db.expense.findMany({
      where: { userId: user.id, date: { gte: startOfMonth, lt: endOfMonth } },
    }),
    db.budget.findMany({ where: { userId: user.id, year, month } }),
    db.savedListing.count({ where: { userId: user.id } }),
    db.notification.count({ where: { userId: user.id, isRead: false } }),
    db.property.findMany({
      where: { status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      take: 3,
      include: { locality: { select: { name: true } } },
    }),
    db.marketplaceItem.findMany({
      where: { status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      take: 3,
      include: { locality: { select: { name: true } } },
    }),
    db.academicAnnouncement.findMany({
      orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
      take: 3,
      include: { university: { select: { shortName: true, name: true } } },
    }),
  ]);

  const finance = computeMonthlyFinanceSummary({ transactions, budgets, year, month, now });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Welcome back, {user.fullName.split(" ")[0]}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Here&apos;s your Greater Noida campus snapshot for{" "}
            {now.toLocaleString("en-IN", { month: "long", year: "numeric" })}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!user.onboardingCompleted && (
            <Link href="/onboarding">
              <Button variant="outline" size="sm">
                Complete onboarding
              </Button>
            </Link>
          )}
          <Link href="/finance">
            <Button size="sm" className="gap-1.5">
              <Wallet className="h-3.5 w-3.5" />
              Add expense
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Spent this month</span>
              <TrendingDown className="h-4 w-4 text-primary" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">{formatINR(finance.totalSpent)}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Daily avg {formatINR(finance.dailyAverage)}
              {finance.totalBudget > 0 ? ` · Budget ${formatINR(finance.totalBudget)}` : ""}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Remaining balance</span>
              <Wallet className="h-4 w-4 text-emerald-600" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {formatINR(finance.remainingBudget)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Savings rate: {finance.savingsRate}% of income
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Saved listings</span>
              <Building2 className="h-4 w-4 text-indigo-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">{savedCount}</CardTitle>
          </CardHeader>
          <CardContent>
            <Link href="/accommodation" className="text-xs font-medium text-primary hover:underline">
              Explore stays →
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Unread updates</span>
              <MessageSquare className="h-4 w-4 text-amber-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">{unreadNotifications}</CardTitle>
          </CardHeader>
          <CardContent>
            <Link href="/notifications" className="text-xs font-medium text-primary hover:underline">
              View notifications →
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Budget Alerts */}
      {finance.alerts.length > 0 && (
        <Card className="border-amber-500/30 bg-amber-500/5">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                Budget Alerts ({finance.alerts.length})
              </p>
              <p className="text-xs text-muted-foreground">{finance.alerts[0]?.message}</p>
            </div>
            <Link href="/finance">
              <Button variant="outline" size="sm">
                Review budgets
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Quick Actions */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Find Zero-Brokerage PG", href: "/accommodation?zeroBrokerage=true", icon: Building2 },
          { label: "Leaving Campus Sale", href: "/marketplace?leavingCampus=true", icon: ShoppingBag },
          { label: "Post Vacancy / Roommate", href: "/relocation/new", icon: Truck },
          { label: "Browse PYQs & Notes", href: "/academics", icon: BookOpen },
        ].map((q) => {
          const Icon = q.icon;
          return (
            <Link
              key={q.label}
              href={q.href}
              className="flex items-center justify-between rounded-2xl border border-border bg-card p-4 text-xs font-medium shadow-xs transition-colors hover:border-primary/40 hover:bg-accent/30"
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 text-primary" />
                {q.label}
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
            </Link>
          );
        })}
      </div>

      {/* Main 3-column Feed */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle>Latest Stays</CardTitle>
              <CardDescription>Recently active rooms & PGs</CardDescription>
            </div>
            <Link href="/accommodation" className="text-xs font-medium text-primary hover:underline">
              All
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentProperties.map((p) => (
              <Link
                key={p.id}
                href={`/accommodation/${p.id}`}
                className="block rounded-xl border border-border p-3 transition-colors hover:bg-secondary/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold line-clamp-1">{p.title}</p>
                  <span className="shrink-0 text-xs font-semibold text-primary">
                    {formatINR(p.monthlyRent)}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>{p.locality.name}</span>
                  <Badge variant={p.verificationStatus === "VERIFIED" ? "success" : "secondary"}>
                    {p.verificationStatus === "VERIFIED" ? "Verified" : "Pending"}
                  </Badge>
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle>Marketplace Deals</CardTitle>
              <CardDescription>Student-to-student essentials</CardDescription>
            </div>
            <Link href="/marketplace" className="text-xs font-medium text-primary hover:underline">
              All
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentItems.map((item) => (
              <Link
                key={item.id}
                href={`/marketplace/${item.id}`}
                className="block rounded-xl border border-border p-3 transition-colors hover:bg-secondary/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold line-clamp-1">{item.title}</p>
                  <span className="shrink-0 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {item.intent === "FREE"
                      ? "Free"
                      : item.intent === "RENT"
                        ? `${formatINR(item.rentPerMonth ?? 0)}/mo`
                        : formatINR(item.price)}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>{item.locality.name}</span>
                  {item.isLeavingCampus && <Badge variant="warning">Leaving Sale</Badge>}
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle>Academic Updates</CardTitle>
              <CardDescription>University notices & exams</CardDescription>
            </div>
            <Link href="/academics" className="text-xs font-medium text-primary hover:underline">
              Hub
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {announcements.map((a) => (
              <div key={a.id} className="rounded-xl border border-border p-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={a.isPinned ? "default" : "secondary"}>{a.category}</Badge>
                  <span className="text-[11px] text-muted-foreground">
                    {formatRelativeTime(a.createdAt)}
                  </span>
                </div>
                <p className="mt-1.5 text-xs font-semibold">{a.title}</p>
                <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2">{a.content}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
