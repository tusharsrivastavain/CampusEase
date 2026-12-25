"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Calculator, CheckCircle2, MapPin, Plus, ShieldAlert, Truck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label } from "@/components/ui/input";
import { Skeleton, EmptyState } from "@/components/ui/feedback";
import { ReportDialog } from "@/components/shared/report-dialog";
import { DEFAULT_RELOCATION_CHECKLIST } from "@/lib/constants";
import { formatEnumLabel, formatINR, formatShortDate } from "@/lib/utils";

interface RelocationItem {
  id: string;
  title: string;
  description: string;
  addressHint: string;
  accommodationType: string;
  vacancyDate: string;
  currentMonthlyRent: number;
  securityDeposit: number;
  furnitureAvailable: boolean;
  furnitureDetails: string | null;
  ownerApprovalStatus: string;
  locality: { name: string };
  author: { fullName: string; course: string | null; academicYear: number | null };
}

export default function RelocationPage() {
  const [posts, setPosts] = useState<RelocationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  // Moving Expense Calculator
  const [distanceKm, setDistanceKm] = useState(12);
  const [boxes, setBoxes] = useState(6);
  const [heavyItems, setHeavyItems] = useState(1);
  const [depositLocked, setDepositLocked] = useState(7500);

  useEffect(() => {
    fetch("/api/relocation")
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) setPosts(json.data.items);
      })
      .finally(() => setLoading(false));
  }, []);

  const transportEstimate = Math.round(250 + distanceKm * 35 + boxes * 60 + heavyItems * 300);
  const packingEstimate = boxes * 80;
  const totalMovingEstimate = transportEstimate + packingEstimate;

  function renderOwnerBadge(status: string) {
    if (status === "OWNER_APPROVED") {
      return (
        <Badge variant="success">
          <CheckCircle2 className="h-3 w-3" /> Owner Approved
        </Badge>
      );
    }
    if (status === "PENDING_OWNER_APPROVAL") {
      return <Badge variant="warning">Pending Owner Approval</Badge>;
    }
    if (status === "DECLINED") {
      return <Badge variant="destructive">Owner Declined</Badge>;
    }
    return <Badge variant="secondary">Student Enquiry Only (Not Owner-Approved)</Badge>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Student Relocation Assistant</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Discover replacement rooms, pass along furniture, and plan a stress-free move.
          </p>
        </div>
        <Link href="/relocation/new">
          <Button size="sm" className="gap-1.5">
            <Plus className="h-4 w-4" /> Announce Vacating
          </Button>
        </Link>
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-xs text-amber-800 dark:text-amber-300">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          <strong>Important:</strong> A student&apos;s room-transfer post is <em>not</em> a
          confirmed tenancy. Always verify written approval and security deposit terms directly
          with the property owner before paying.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Listings */}
        <div className="space-y-4 lg:col-span-2">
          <h2 className="text-base font-semibold">Available Replacement Rooms</h2>
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-36 w-full rounded-2xl" />
              <Skeleton className="h-36 w-full rounded-2xl" />
            </div>
          ) : posts.length === 0 ? (
            <EmptyState
              icon={<Truck className="h-5 w-5" />}
              title="No active vacancy posts"
              description="Announce when you are leaving your PG or flat to help juniors skip brokerage."
            />
          ) : (
            posts.map((p) => (
              <Card key={p.id}>
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {renderOwnerBadge(p.ownerApprovalStatus)}
                      <Badge variant="outline">{formatEnumLabel(p.accommodationType)}</Badge>
                    </div>
                    <ReportDialog targetType="RELOCATION_POST" targetId={p.id} />
                  </div>
                  <CardTitle className="text-base pt-1">{p.title}</CardTitle>
                  <CardDescription className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {p.addressHint}, {p.locality.name}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-xs text-muted-foreground leading-relaxed">{p.description}</p>
                  <div className="grid gap-2 rounded-xl bg-secondary/50 p-3 text-xs sm:grid-cols-3">
                    <div>
                      <span className="text-muted-foreground">Rent</span>
                      <p className="font-semibold">{formatINR(p.currentMonthlyRent)}/mo</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Deposit</span>
                      <p className="font-semibold">{formatINR(p.securityDeposit)}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Vacancy Date</span>
                      <p className="font-semibold">{formatShortDate(p.vacancyDate)}</p>
                    </div>
                  </div>
                  {p.furnitureAvailable && p.furnitureDetails && (
                    <p className="text-xs text-emerald-700 dark:text-emerald-400">
                      <strong>Furniture available:</strong> {p.furnitureDetails}
                    </p>
                  )}
                  <p className="text-[11px] text-muted-foreground">
                    Posted by {p.author.fullName}
                    {p.author.course ? ` · ${p.author.course}` : ""}
                  </p>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Checklist & Calculator */}
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Calculator className="h-4 w-4 text-primary" /> Moving Expense Calculator
              </CardTitle>
              <CardDescription>Estimate local Greater Noida shifting costs.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <Label>Distance (km)</Label>
                  <Input
                    type="number"
                    min={1}
                    value={distanceKm}
                    onChange={(e) => setDistanceKm(Number(e.target.value) || 0)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Luggage / Boxes</Label>
                  <Input
                    type="number"
                    min={0}
                    value={boxes}
                    onChange={(e) => setBoxes(Number(e.target.value) || 0)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Heavy Furniture</Label>
                  <Input
                    type="number"
                    min={0}
                    value={heavyItems}
                    onChange={(e) => setHeavyItems(Number(e.target.value) || 0)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>New Deposit (₹)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={depositLocked}
                    onChange={(e) => setDepositLocked(Number(e.target.value) || 0)}
                  />
                </div>
              </div>
              <div className="space-y-1.5 rounded-xl bg-accent/50 p-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Auto/Tempo & helpers</span>
                  <span className="font-medium">{formatINR(transportEstimate)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Cartons & tape</span>
                  <span className="font-medium">{formatINR(packingEstimate)}</span>
                </div>
                <div className="flex justify-between border-t border-border pt-1.5 text-sm font-bold text-primary">
                  <span>Upfront Cash Needed</span>
                  <span>{formatINR(totalMovingEstimate + depositLocked)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Relocation Checklist</CardTitle>
              <CardDescription>
                {Object.values(checked).filter(Boolean).length} /{" "}
                {DEFAULT_RELOCATION_CHECKLIST.length} completed
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {DEFAULT_RELOCATION_CHECKLIST.map((step) => (
                <label key={step.id} className="flex cursor-pointer items-start gap-2.5 text-xs">
                  <input
                    type="checkbox"
                    checked={Boolean(checked[step.id])}
                    onChange={(e) => setChecked({ ...checked, [step.id]: e.target.checked })}
                    className="mt-0.5 rounded"
                  />
                  <span className={checked[step.id] ? "line-through text-muted-foreground" : ""}>
                    {step.title}
                  </span>
                </label>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
