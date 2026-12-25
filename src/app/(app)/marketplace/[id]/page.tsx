"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, Heart, MapPin, ShoppingBag } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/feedback";
import { ReportDialog } from "@/components/shared/report-dialog";
import { formatEnumLabel, formatINR, formatShortDate } from "@/lib/utils";

interface ItemDetail {
  id: string;
  title: string;
  description: string;
  category: string;
  intent: string;
  condition: string;
  price: number;
  rentPerMonth: number | null;
  negotiable: boolean;
  isLeavingCampus: boolean;
  leavingDate: string | null;
  isSaved: boolean;
  locality: { name: string };
  city: { name: string };
  seller: { fullName: string; course: string | null; academicYear: number | null; college: { shortName: string | null; name: string } | null };
  images: { id: string; url: string }[];
}

export default function MarketplaceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<ItemDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState("");
  const [offeredPrice, setOfferedPrice] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/marketplace/${id}`);
      const json = await res.json();
      if (json.ok) {
        setItem(json.data.item);
        setSaved(Boolean(json.data.item.isSaved));
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleWishlist() {
    const res = await fetch("/api/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetType: "MARKETPLACE_ITEM", targetId: id }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error?.message || "Please sign in first.");
      return;
    }
    setSaved(json.data.saved);
    toast.success(json.data.saved ? "Added to wishlist." : "Removed from wishlist.");
  }

  async function sendEnquiry(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch(`/api/marketplace/${id}/enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          offeredPrice: offeredPrice ? Number(offeredPrice) : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || "Please sign in to message the seller.");
        return;
      }
      toast.success("Enquiry sent! View replies in Messages.");
      setMessage("");
      setOfferedPrice("");
    } finally {
      setSending(false);
    }
  }

  if (loading) return <Skeleton className="h-80 w-full rounded-2xl" />;
  if (!item) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm font-medium">Listing not found.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/marketplace" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Marketplace
        </Link>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={toggleWishlist} className="gap-1.5">
            <Heart className={`h-3.5 w-3.5 ${saved ? "fill-rose-500 text-rose-500" : ""}`} />
            {saved ? "Wishlisted" : "Wishlist"}
          </Button>
          <ReportDialog targetType="MARKETPLACE_ITEM" targetId={item.id} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="flex h-72 items-center justify-center overflow-hidden rounded-2xl border border-border bg-secondary">
            {item.images[0]?.url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.images[0].url} alt={item.title} className="h-full w-full object-cover" />
            ) : (
              <ShoppingBag className="h-12 w-12 text-muted-foreground/60" />
            )}
          </div>
          <Card>
            <CardHeader>
              <div className="flex flex-wrap gap-2">
                <Badge>{item.intent}</Badge>
                <Badge variant="outline">{formatEnumLabel(item.category)}</Badge>
                <Badge variant="outline">{formatEnumLabel(item.condition)}</Badge>
                {item.isLeavingCampus && <Badge variant="warning">Leaving Campus Sale</Badge>}
              </div>
              <CardTitle className="text-xl pt-1">{item.title}</CardTitle>
              <CardDescription className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" /> {item.locality.name}, {item.city.name}
                {item.leavingDate ? ` · Leaving ${formatShortDate(item.leavingDate)}` : ""}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                {item.description}
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit sticky top-20">
          <CardHeader>
            <CardTitle className="text-2xl font-bold text-primary">
              {item.intent === "FREE"
                ? "Free Giveaway"
                : item.intent === "RENT"
                  ? `${formatINR(item.rentPerMonth ?? 0)}/mo`
                  : formatINR(item.price)}
            </CardTitle>
            <CardDescription>
              {item.negotiable && item.intent !== "FREE" ? "Price is negotiable · " : ""}
              Seller: {item.seller.fullName}
              {item.seller.college?.shortName ? ` (${item.seller.college.shortName})` : ""}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="rounded-xl bg-amber-500/10 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-300">
              Meet in daylight at a campus/public spot. CampusEase does not collect payments or
              provide escrow in this version.
            </p>
            <form onSubmit={sendEnquiry} className="space-y-3">
              {item.intent !== "FREE" && (
                <div className="space-y-1">
                  <Label>Your Offer (₹, optional)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={offeredPrice}
                    onChange={(e) => setOfferedPrice(e.target.value)}
                    placeholder="Suggest a fair price"
                  />
                </div>
              )}
              <div className="space-y-1">
                <Label>Message seller</Label>
                <Textarea
                  required
                  minLength={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Is this still available? Where can I pick it up?"
                />
              </div>
              <Button type="submit" className="w-full" isLoading={sending}>
                Send Enquiry
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
