"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { GraduationCap, MapPin, Plus, Search, ShoppingBag } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState, Skeleton } from "@/components/ui/feedback";
import { MARKETPLACE_CATEGORIES, MARKETPLACE_INTENTS } from "@/lib/constants";
import { formatEnumLabel, formatINR } from "@/lib/utils";

interface MktItem {
  id: string;
  title: string;
  category: string;
  intent: string;
  condition: string;
  price: number;
  rentPerMonth: number | null;
  negotiable: boolean;
  isLeavingCampus: boolean;
  locality: { name: string };
  seller: { fullName: string; academicYear: number | null };
  images: { url: string }[];
}

export default function MarketplacePage() {
  const [items, setItems] = useState<MktItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [intent, setIntent] = useState("");
  const [leavingOnly, setLeavingOnly] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (q.trim()) p.set("q", q.trim());
      if (category) p.set("category", category);
      if (intent) p.set("intent", intent);
      if (leavingOnly) p.set("leavingCampus", "true");
      const res = await fetch(`/api/marketplace?${p.toString()}`);
      const json = await res.json();
      if (json.ok) setItems(json.data.items);
    } finally {
      setLoading(false);
    }
  }, [q, category, intent, leavingOnly]);

  useEffect(() => {
    const t = setTimeout(load, 150);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Student Marketplace</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Buy, sell, rent, or give away essentials directly with verified campus peers. No escrow fees.
          </p>
        </div>
        <Link href="/marketplace/new">
          <Button size="sm" className="gap-1.5">
            <Plus className="h-4 w-4" /> Sell / Rent Item
          </Button>
        </Link>
      </div>

      {/* Leaving Campus Sale Banner */}
      <button
        type="button"
        onClick={() => setLeavingOnly(!leavingOnly)}
        className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition-all cursor-pointer ${
          leavingOnly
            ? "border-amber-500 bg-amber-500/10"
            : "border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-transparent hover:border-amber-500/60"
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold">Leaving Campus Sale</p>
            <p className="text-xs text-muted-foreground">
              Discover affordable desks, induction cooktops, coolers & books from graduating seniors.
            </p>
          </div>
        </div>
        <Badge variant={leavingOnly ? "warning" : "outline"}>
          {leavingOnly ? "Active Filter · Clear" : "Filter Sale"}
        </Badge>
      </button>

      {/* Filters */}
      <Card>
        <CardContent className="grid gap-3 pt-5 sm:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search tables, coolers, books…"
              className="pl-9"
            />
          </div>
          <Select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {MARKETPLACE_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </Select>
          <Select value={intent} onChange={(e) => setIntent(e.target.value)}>
            <option value="">All listing types</option>
            {MARKETPLACE_INTENTS.map((i) => (
              <option key={i.value} value={i.value}>{i.label}</option>
            ))}
          </Select>
        </CardContent>
      </Card>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-64 rounded-2xl" />)}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" />}
          title="No items match your filter"
          description="Try clearing the search or post your own student essential."
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Link
              key={item.id}
              href={`/marketplace/${item.id}`}
              className="group overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
            >
              <div className="relative flex h-40 items-center justify-center bg-secondary/70">
                {item.images[0]?.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.images[0].url}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ShoppingBag className="h-9 w-9 text-muted-foreground/60" />
                )}
                <div className="absolute left-3 top-3 flex gap-1.5">
                  <Badge
                    variant={
                      item.intent === "FREE"
                        ? "success"
                        : item.intent === "RENT"
                          ? "info"
                          : "default"
                    }
                    className="bg-card/95 backdrop-blur-sm"
                  >
                    {item.intent}
                  </Badge>
                  {item.isLeavingCampus && (
                    <Badge variant="warning" className="bg-card/95 backdrop-blur-sm">
                      Leaving Sale
                    </Badge>
                  )}
                </div>
              </div>
              <div className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold line-clamp-1 group-hover:text-primary">
                    {item.title}
                  </h3>
                  <span className="shrink-0 text-sm font-bold text-primary">
                    {item.intent === "FREE"
                      ? "Free"
                      : item.intent === "RENT"
                        ? `${formatINR(item.rentPerMonth ?? 0)}/mo`
                        : formatINR(item.price)}
                  </span>
                </div>
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  {item.locality.name} · {formatEnumLabel(item.condition)}
                </p>
                <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
                  <span>{item.seller.fullName}</span>
                  <span>{item.negotiable && item.intent !== "FREE" ? "Negotiable" : formatEnumLabel(item.category)}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
