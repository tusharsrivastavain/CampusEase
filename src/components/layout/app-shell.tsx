"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Bell,
  BookOpen,
  Building2,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  ShieldCheck,
  ShoppingBag,
  Truck,
  User,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";
import { Badge } from "@/components/ui/badge";

export interface ShellUser {
  id: string;
  fullName: string;
  email: string;
  roles: string[];
  emailVerified: boolean;
  ownerVerified: boolean;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/accommodation", label: "Accommodation", icon: Building2 },
  { href: "/marketplace", label: "Marketplace", icon: ShoppingBag },
  { href: "/relocation", label: "Relocation", icon: Truck },
  { href: "/finance", label: "Finance & Budget", icon: Wallet },
  { href: "/academics", label: "Academic Hub", icon: BookOpen },
  { href: "/community", label: "Community", icon: Users },
];

const SECONDARY_ITEMS = [
  { href: "/messages", label: "Messages", icon: MessageSquare },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/profile", label: "Profile", icon: User },
];

export function AppShell({
  user,
  children,
}: {
  user: ShellUser | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isStaff =
    user?.roles.includes("ADMIN") || user?.roles.includes("MODERATOR");
  const isOwner =
    user?.roles.includes("PROPERTY_OWNER") || user?.roles.includes("ADMIN");

  async function handleLogout() {
    const res = await fetch("/api/auth/logout", { method: "POST" });
    if (res.ok) {
      toast.success("Signed out safely.");
      router.push("/");
      router.refresh();
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex h-16 items-center justify-between px-5">
          <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <Compass className="h-4 w-4" />
            </span>
            <span className="text-base">CampusEase</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-1 px-3 py-2" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {isOwner && (
            <Link
              href="/accommodation/owner"
              onClick={() => setMobileOpen(false)}
              className={cn(
                "mt-2 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                pathname.startsWith("/accommodation/owner")
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <Building2 className="h-4 w-4 shrink-0" />
              <span>Owner Studio</span>
            </Link>
          )}
        </nav>

        <div className="my-3 border-t border-border px-3 pt-3">
          <nav className="space-y-1" aria-label="Account">
            {SECONDARY_ITEMS.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            {isStaff && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  pathname.startsWith("/admin")
                    ? "bg-primary/10 text-primary"
                    : "text-primary/80 hover:bg-primary/10 hover:text-primary"
                )}
              >
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Admin Console</span>
              </Link>
            )}
          </nav>
        </div>
      </div>

      <div className="border-t border-border p-3">
        {user ? (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-secondary/60 px-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold">{user.fullName}</p>
              <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-card hover:text-destructive cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <Link
            href="/login"
            className="flex w-full items-center justify-center rounded-xl bg-primary px-3 py-2 text-xs font-medium text-primary-foreground hover:opacity-95"
          >
            Sign in to CampusEase
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-card lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 h-full w-64 border-r border-border bg-card shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg p-2 text-muted-foreground hover:bg-secondary lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Badge variant="outline" className="hidden sm:inline-flex">
              Greater Noida, UP
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            {user && !user.emailVerified && (
              <Badge variant="warning" className="hidden sm:inline-flex">
                Email unverified
              </Badge>
            )}
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
