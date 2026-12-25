import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Compass,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Users,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const MODULES = [
  {
    icon: Building2,
    title: "Smart Accommodation Finder",
    desc: "Zero-brokerage PGs, hostels, and shared flats near Knowledge Park, Alpha, Delta & Jagat Farm with honest verification badges.",
    href: "/accommodation",
    accent: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
  },
  {
    icon: ShoppingBag,
    title: "Student Marketplace & Leaving Sale",
    desc: "Buy, sell, rent, or give away study tables, coolers, mattresses, induction cooktops, and lab gear directly with seniors.",
    href: "/marketplace",
    accent: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  {
    icon: Truck,
    title: "Relocation Assistant",
    desc: "Find replacement tenants, view owner approval status clearly, plan your move with a checklist, and estimate shifting costs.",
    href: "/relocation",
    accent: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  {
    icon: Wallet,
    title: "Finance & Budget Manager",
    desc: "Track monthly rent, mess, metro, and personal spending with Recharts analytics, savings rate, overspending alerts, and CSV exports.",
    href: "/finance",
    accent: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  },
  {
    icon: BookOpen,
    title: "Academic Resource Hub",
    desc: "Verified PYQs, subject-wise notes, lab manuals, viva banks, and exam announcements filtered by university, branch & semester.",
    href: "/academics",
    accent: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  },
  {
    icon: Users,
    title: "Community & City Guide",
    desc: "Peer Q&A, affordable thali recommendations, Aqua Line metro tips, print shops, and college groups across Greater Noida.",
    href: "/community",
    accent: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  },
];

const LOCALITIES = [
  "Knowledge Park",
  "Alpha 1",
  "Alpha 2",
  "Delta 1",
  "Delta 2",
  "Jagat Farm",
  "Pari Chowk",
];

export default async function LandingPage() {
  const user = await getCurrentUser();

  const [propertyCount, marketplaceCount, resourceCount, localityCount] = await Promise.all([
    db.property.count({ where: { status: "ACTIVE" } }).catch(() => 0),
    db.marketplaceItem.count({ where: { status: "ACTIVE" } }).catch(() => 0),
    db.academicResource.count({ where: { verificationStatus: "VERIFIED" } }).catch(() => 0),
    db.locality.count({ where: { isActive: true } }).catch(() => 7),
  ]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border/80 bg-card/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <Compass className="h-4 w-4" />
            </span>
            <span className="text-base">CampusEase</span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <Link href="/accommodation" className="hover:text-foreground transition-colors">
              Accommodation
            </Link>
            <Link href="/marketplace" className="hover:text-foreground transition-colors">
              Marketplace
            </Link>
            <Link href="/academics" className="hover:text-foreground transition-colors">
              Academics
            </Link>
            <Link href="/community" className="hover:text-foreground transition-colors">
              Community
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <Link href="/dashboard">
                <Button size="sm">Open Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link href="/register">
                  <Button size="sm">Get started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border bg-card">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(79,70,229,0.09),transparent_60%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <Badge className="mb-5 px-3 py-1 text-xs">
              Built for students relocating to Greater Noida, UP
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Every essential for{" "}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">
                life on campus
              </span>
              , in one calm platform.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base text-muted-foreground leading-relaxed sm:text-lg">
              Skip unnecessary brokerage, buy affordable essentials from graduating seniors,
              plan smooth relocations, control monthly budgets, and access verified PYQs —
              all backed by role-protected, community-moderated infrastructure.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href={user ? "/dashboard" : "/register"}>
                <Button size="lg" className="gap-2">
                  {user ? "Go to Dashboard" : "Create free student account"}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/accommodation">
                <Button size="lg" variant="outline">
                  Browse verified PGs
                </Button>
              </Link>
            </div>
          </div>

          {/* Live DB stats */}
          <div className="mx-auto mt-16 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: "Active Stays", value: propertyCount },
              { label: "Student Items", value: marketplaceCount },
              { label: "Verified Resources", value: resourceCount },
              { label: "Localities Covered", value: localityCount },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-border bg-background/80 p-4 text-center backdrop-blur-sm"
              >
                <p className="text-2xl font-bold tracking-tight">{stat.value}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Six Modules */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mb-12 max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Six integrated modules. Zero fragmentation.
          </h2>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed sm:text-base">
            Every workflow connects to a live PostgreSQL database with strict validation,
            reporting tools, and administrative review.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m) => {
            const Icon = m.icon;
            return (
              <Link
                key={m.title}
                href={m.href}
                className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
              >
                <div>
                  <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${m.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold tracking-tight group-hover:text-primary transition-colors">
                    {m.title}
                  </h3>
                  <p className="mt-2 text-xs text-muted-foreground leading-relaxed sm:text-sm">
                    {m.desc}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-primary">
                  Explore module
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Greater Noida Localities & Trust */}
      <section className="border-t border-border bg-card">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <Badge variant="secondary" className="mb-3">
              Initial launch market
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight">
              Hyper-local across Greater Noida
            </h2>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              Starting where thousands of students arrive every semester around NIET, GL Bajaj,
              Galgotias, and Sharda University — architected to scale cleanly to every Indian
              university city.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {LOCALITIES.map((loc) => (
                <Link
                  key={loc}
                  href={`/accommodation?q=${encodeURIComponent(loc)}`}
                  className="rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-medium transition-colors hover:border-primary hover:text-primary"
                >
                  {loc}
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-background p-6">
            <div className="mb-4 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-base font-semibold">Built on honest verification & security</h3>
            </div>
            <ul className="space-y-3 text-sm text-muted-foreground">
              {[
                "Properties are never labelled Verified without actual staff review.",
                "Room-transfer enquiries clearly distinguish pending vs owner-approved status.",
                "Academic PDFs require copyright attestation and moderator approval.",
                "No banking passwords, UPI PINs, or OTPs are ever requested.",
                "Strict server-side RBAC, scrypt password hashing, DB sessions & RLS policies.",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <Compass className="h-4 w-4 text-primary" />
            CampusEase
          </div>
          <p>Greater Noida, Uttar Pradesh · Student Lifestyle & Support Platform</p>
        </div>
      </footer>
    </div>
  );
}
