"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowLeft,
  Building2,
  Heart,
  MapPin,
  ShieldCheck,
  Star,
  Utensils,
  Wifi,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/feedback";
import { ReportDialog } from "@/components/shared/report-dialog";
import { formatEnumLabel, formatINR, formatShortDate } from "@/lib/utils";

interface PropertyDetail {
  id: string;
  title: string;
  description: string;
  accommodationType: string;
  address: string;
  monthlyRent: number;
  securityDeposit: number;
  brokerageAmount: number;
  brokerageNote: string | null;
  electricityCharges: string;
  genderPreference: string;
  furnishing: string;
  foodAvailable: boolean;
  wifiAvailable: boolean;
  sharingCapacity: number;
  availableFrom: string;
  verificationStatus: string;
  contactPhone: string | null;
  avgRating: number | null;
  isSaved: boolean;
  city: { name: string; state: string };
  locality: { name: string; pincode: string | null };
  nearestCollege: { name: string; shortName: string | null } | null;
  owner: { fullName: string; ownerVerified: boolean };
  images: { id: string; url: string; caption: string | null }[];
  amenities: { name: string }[];
  reviews: {
    id: string;
    rating: number;
    comment: string;
    stayVerified: boolean;
    createdAt: string;
    author: { fullName: string; course: string | null };
  }[];
}

export default function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [property, setProperty] = useState<PropertyDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);

  // Enquiry form
  const [enquiryMsg, setEnquiryMsg] = useState("");
  const [moveInDate, setMoveInDate] = useState("");
  const [sending, setSending] = useState(false);

  // Review form
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [reviewing, setReviewing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/properties/${id}`);
      const json = await res.json();
      if (json.ok) {
        setProperty(json.data.property);
        setSaved(Boolean(json.data.property.isSaved));
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleSave() {
    const res = await fetch("/api/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetType: "PROPERTY", targetId: id }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error?.message || "Please sign in to save listings.");
      return;
    }
    setSaved(json.data.saved);
    toast.success(json.data.saved ? "Saved to favourites." : "Removed from favourites.");
  }

  async function sendEnquiry(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch(`/api/properties/${id}/enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: enquiryMsg, moveInDate: moveInDate || undefined }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || "Please sign in to contact the owner.");
        return;
      }
      toast.success("Enquiry sent! Track replies in Messages.");
      setEnquiryMsg("");
    } finally {
      setSending(false);
    }
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    setReviewing(true);
    try {
      const res = await fetch(`/api/properties/${id}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: Number(rating), comment }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || "Could not submit review.");
        return;
      }
      toast.success("Review submitted.");
      setComment("");
      load();
    } finally {
      setReviewing(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  if (!property) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm font-medium">Listing not found.</p>
        <Link href="/accommodation" className="mt-3 inline-block text-xs text-primary underline">
          Back to Accommodation
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/accommodation"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to stays
        </Link>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={toggleSave} className="gap-1.5">
            <Heart className={`h-3.5 w-3.5 ${saved ? "fill-rose-500 text-rose-500" : ""}`} />
            {saved ? "Saved" : "Save"}
          </Button>
          <ReportDialog targetType="PROPERTY" targetId={property.id} />
        </div>
      </div>

      {/* Gallery */}
      <div className="grid gap-3 md:grid-cols-2">
        {property.images.length > 0 ? (
          property.images.slice(0, 2).map((img) => (
            <div key={img.id} className="h-64 overflow-hidden rounded-2xl bg-secondary">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt={img.caption || property.title} className="h-full w-full object-cover" />
            </div>
          ))
        ) : (
          <div className="col-span-full flex h-56 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
            <Building2 className="h-10 w-10" />
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {property.verificationStatus === "VERIFIED" ? (
                <Badge variant="success">
                  <ShieldCheck className="h-3 w-3" /> Verified Listing
                </Badge>
              ) : (
                <Badge variant="warning">Pending Verification</Badge>
              )}
              <Badge variant="outline">{formatEnumLabel(property.accommodationType)}</Badge>
              <Badge variant="outline">Gender: {formatEnumLabel(property.genderPreference)}</Badge>
              <Badge variant="outline">{formatEnumLabel(property.furnishing)}</Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight">{property.title}</h1>
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4 shrink-0" />
              {property.address}, {property.locality.name}, {property.city.name}
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>About this stay</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                {property.description}
              </p>
              <div className="grid gap-3 border-t border-border pt-4 text-xs sm:grid-cols-3">
                <div>
                  <span className="text-muted-foreground">Electricity</span>
                  <p className="mt-0.5 font-medium">{property.electricityCharges}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Sharing Capacity</span>
                  <p className="mt-0.5 font-medium">{property.sharingCapacity} student(s) / room</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Available From</span>
                  <p className="mt-0.5 font-medium">{formatShortDate(property.availableFrom)}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                {property.foodAvailable && (
                  <Badge variant="secondary">
                    <Utensils className="h-3 w-3" /> Food Available
                  </Badge>
                )}
                {property.wifiAvailable && (
                  <Badge variant="secondary">
                    <Wifi className="h-3 w-3" /> Wi-Fi Available
                  </Badge>
                )}
                {property.amenities.map((a) => (
                  <Badge key={a.name} variant="outline">
                    {a.name}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Reviews */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                Student Reviews
                {property.avgRating && (
                  <Badge variant="default">
                    <Star className="h-3 w-3 fill-current" /> {property.avgRating}
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                Verified Stay badges appear only when an enquiry stay is confirmed.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {property.reviews.map((r) => (
                <div key={r.id} className="rounded-xl border border-border p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{r.author.fullName}</span>
                      {r.stayVerified && <Badge variant="success">Verified Stay</Badge>}
                    </div>
                    <span className="font-medium text-amber-600">{"★".repeat(r.rating)}</span>
                  </div>
                  <p className="mt-1.5 text-muted-foreground">{r.comment}</p>
                </div>
              ))}

              <form onSubmit={submitReview} className="space-y-3 border-t border-border pt-4">
                <p className="text-xs font-semibold">Write a review</p>
                <div className="flex items-center gap-3">
                  <Label htmlFor="rev-rating">Rating</Label>
                  <Select
                    id="rev-rating"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="w-28"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={String(n)}>
                        {n} Star{n > 1 ? "s" : ""}
                      </option>
                    ))}
                  </Select>
                </div>
                <Textarea
                  required
                  minLength={10}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share honest feedback about cleanliness, food, Wi-Fi, and locality…"
                />
                <Button type="submit" size="sm" isLoading={reviewing}>
                  Post review
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Sticky Pricing & Contact Card */}
        <div className="space-y-4">
          <Card className="sticky top-20">
            <CardHeader>
              <CardTitle className="text-2xl font-bold text-primary">
                {formatINR(property.monthlyRent)}
                <span className="text-xs font-normal text-muted-foreground"> / month</span>
              </CardTitle>
              <CardDescription>
                Deposit: {formatINR(property.securityDeposit)} · Brokerage:{" "}
                {property.brokerageAmount === 0 ? "₹0 (Zero)" : formatINR(property.brokerageAmount)}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-xl bg-secondary/60 p-3 text-xs">
                <p className="font-semibold flex items-center gap-1.5">
                  Owner: {property.owner.fullName}
                  {property.owner.ownerVerified && (
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  )}
                </p>
                <p className="mt-0.5 text-muted-foreground">
                  {property.owner.ownerVerified
                    ? "Verified Property Owner"
                    : "Owner verification pending"}
                </p>
              </div>
              <form onSubmit={sendEnquiry} className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="enq-date">Preferred move-in date</Label>
                  <Input
                    id="enq-date"
                    type="date"
                    value={moveInDate}
                    onChange={(e) => setMoveInDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="enq-msg">Message owner</Label>
                  <Textarea
                    id="enq-msg"
                    required
                    minLength={10}
                    value={enquiryMsg}
                    onChange={(e) => setEnquiryMsg(e.target.value)}
                    placeholder="Ask about availability, room visit timing, or mess menu…"
                  />
                </div>
                <Button type="submit" className="w-full" isLoading={sending}>
                  Send enquiry
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
