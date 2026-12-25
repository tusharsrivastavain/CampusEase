"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  MapPin,
  Search,
  ShieldCheck,
  Utensils,
  Wifi,
  Map,
  LayoutGrid,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState, Skeleton } from "@/components/ui/feedback";
import { PropertyLocalityMap } from "@/components/maps/property-map";
import { ACCOMMODATION_TYPES } from "@/lib/constants";
import { formatEnumLabel, formatINR } from "@/lib/utils";

interface PropertyItem {
  id: string;
  title: string;
  accommodationType: string;
  monthlyRent: number;
  securityDeposit: number;
  brokerageAmount: number;
  genderPreference: string;
  furnishing: string;
  foodAvailable: boolean;
  wifiAvailable: boolean;
  sharingCapacity: number;
  distanceToCollegeKm: number | null;
  verificationStatus: string;
  latitude: number | null;
  longitude: number | null;
  locality: { id: string; name: string; latitude: number | null; longitude: number | null };
  nearestCollege: { name: string; shortName: string | null } | null;
  owner: { fullName: string; ownerVerified: boolean };
  images: { url: string; caption: string | null }[];
}

export default function AccommodationPage() {
  const [items, setItems] = useState<PropertyItem[]>([]);
  const [localities, setLocalities] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"grid" | "map">("grid");

  // Filters
  const [q, setQ] = useState("");
  const [localityId, setLocalityId] = useState("");
  const [type, setType] = useState("");
  const [gender, setGender] = useState("");
  const [maxRent, setMaxRent] = useState("");
  const [food, setFood] = useState(false);
  const [wifi, setWifi] = useState(false);
  const [zeroBrokerage, setZeroBrokerage] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const fetchProperties = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (localityId) params.set("localityId", localityId);
      if (type) params.set("type", type);
      if (gender) params.set("gender", gender);
      if (maxRent) params.set("maxRent", maxRent);
      if (food) params.set("food", "true");
      if (wifi) params.set("wifi", "true");
      if (zeroBrokerage) params.set("zeroBrokerage", "true");
      if (verifiedOnly) params.set("verified", "true");

      const res = await fetch(`/api/properties?${params.toString()}`);
      const json = await res.json();
      if (json.ok) setItems(json.data.items);
    } finally {
      setLoading(false);
    }
  }, [q, localityId, type, gender, maxRent, food, wifi, zeroBrokerage, verifiedOnly]);

  useEffect(() => {
    fetch("/api/reference")
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) setLocalities(json.data.localities);
      });
  }, []);

  useEffect(() => {
    const t = setTimeout(fetchProperties, 150);
    return () => clearTimeout(t);
  }, [fetchProperties]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Smart Accommodation Finder</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Compare PGs, hostels, and shared flats across Greater Noida without hidden brokerage.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-border bg-card p-0.5">
            <button
              type="button"
              onClick={() => setView("grid")}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                view === "grid" ? "bg-accent text-accent-foreground" : "text-muted-foreground"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Grid
            </button>
            <button
              type="button"
              onClick={() => setView("map")}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                view === "map" ? "bg-accent text-accent-foreground" : "text-muted-foreground"
              }`}
            >
              <Map className="h-3.5 w-3.5" /> Map
            </button>
          </div>
          <Link href="/accommodation/owner">
            <Button variant="outline" size="sm">
              List a Property
            </Button>
          </Link>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="space-y-3 pt-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search title, locality, landmark…"
                className="pl-9"
              />
            </div>
            <Select value={localityId} onChange={(e) => setLocalityId(e.target.value)}>
              <option value="">All localities</option>
              {localities.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </Select>
            <Select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">All types</option>
              {ACCOMMODATION_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </Select>
            <Select value={gender} onChange={(e) => setGender(e.target.value)}>
              <option value="">Any gender</option>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="ANY">Co-ed / Any</option>
            </Select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="number"
              value={maxRent}
              onChange={(e) => setMaxRent(e.target.value)}
              placeholder="Max rent ₹"
              className="h-8 w-32 text-xs"
            />
            {[
              { active: zeroBrokerage, set: setZeroBrokerage, label: "Zero Brokerage" },
              { active: verifiedOnly, set: setVerifiedOnly, label: "Verified Only" },
              { active: food, set: setFood, label: "Food Included" },
              { active: wifi, set: setWifi, label: "Wi-Fi" },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => chip.set(!chip.active)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  chip.active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-80 w-full rounded-2xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-5 w-5" />}
          title="No matching stays found"
          description="Try widening your rent filter or clearing one of the toggles."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setQ("");
                setLocalityId("");
                setType("");
                setGender("");
                setMaxRent("");
                setFood(false);
                setWifi(false);
                setZeroBrokerage(false);
                setVerifiedOnly(false);
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : view === "map" ? (
        <PropertyLocalityMap properties={items} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => {
            const img = p.images[0]?.url;
            return (
              <Link
                key={p.id}
                href={`/accommodation/${p.id}`}
                className="group overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
              >
                <div className="relative h-44 w-full bg-secondary">
                  {img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={img}
                      alt={p.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-muted-foreground">
                      <Building2 className="h-8 w-8" />
                    </div>
                  )}
                  <div className="absolute left-3 top-3 flex gap-1.5">
                    {p.verificationStatus === "VERIFIED" ? (
                      <Badge variant="success" className="bg-card/95 backdrop-blur-sm">
                        <ShieldCheck className="h-3 w-3" /> Verified
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="bg-card/95 backdrop-blur-sm">
                        Pending Verification
                      </Badge>
                    )}
                    {p.brokerageAmount === 0 && (
                      <Badge variant="info" className="bg-card/95 backdrop-blur-sm">
                        ₹0 Brokerage
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold leading-snug line-clamp-1 group-hover:text-primary">
                      {p.title}
                    </h3>
                    <span className="shrink-0 text-sm font-bold text-primary">
                      {formatINR(p.monthlyRent)}
                      <span className="text-[10px] font-normal text-muted-foreground">/mo</span>
                    </span>
                  </div>
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {p.locality.name}
                      {p.nearestCollege?.shortName
                        ? ` · ${p.distanceToCollegeKm ?? "~"} km from ${p.nearestCollege.shortName}`
                        : ""}
                    </span>
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <Badge variant="outline">{formatEnumLabel(p.accommodationType)}</Badge>
                    <Badge variant="outline">{p.sharingCapacity}-Sharing</Badge>
                    {p.foodAvailable && (
                      <Badge variant="secondary">
                        <Utensils className="h-3 w-3" /> Food
                      </Badge>
                    )}
                    {p.wifiAvailable && (
                      <Badge variant="secondary">
                        <Wifi className="h-3 w-3" /> Wi-Fi
                      </Badge>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
