"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { FileUploadBox } from "@/components/shared/file-upload";
import { ITEM_CONDITIONS, MARKETPLACE_CATEGORIES, MARKETPLACE_INTENTS } from "@/lib/constants";

export default function NewMarketplaceItemPage() {
  const router = useRouter();
  const [cities, setCities] = useState<{ id: string; name: string }[]>([]);
  const [localities, setLocalities] = useState<{ id: string; name: string }[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("STUDY_TABLE");
  const [intent, setIntent] = useState("SELL");
  const [condition, setCondition] = useState("GOOD");
  const [price, setPrice] = useState("1500");
  const [rentPerMonth, setRentPerMonth] = useState("");
  const [negotiable, setNegotiable] = useState(true);
  const [isLeavingCampus, setIsLeavingCampus] = useState(false);
  const [leavingDate, setLeavingDate] = useState("");
  const [cityId, setCityId] = useState("");
  const [localityId, setLocalityId] = useState("");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/reference")
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) {
          setCities(json.data.cities);
          setLocalities(json.data.localities);
          const gn = json.data.cities.find((c: { name: string }) => c.name.includes("Greater Noida"));
          if (gn) setCityId(gn.id);
          if (json.data.localities[0]) setLocalityId(json.data.localities[0].id);
        }
      });
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/marketplace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          category,
          intent,
          condition,
          price: intent === "FREE" ? 0 : Number(price || 0),
          rentPerMonth: intent === "RENT" ? Number(rentPerMonth || 0) : null,
          negotiable,
          isLeavingCampus,
          leavingDate: isLeavingCampus && leavingDate ? leavingDate : null,
          cityId,
          localityId,
          imageUrls,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || "Could not publish listing.");
        return;
      }
      toast.success("Listing published!");
      router.push(`/marketplace/${json.data.item.id}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Post to Student Marketplace</h1>
        <p className="text-sm text-muted-foreground">
          List furniture, electronics, books, or lab gear for fellow students.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Item Details</CardTitle>
          <CardDescription>Clear photos and honest condition tags sell faster.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1">
              <Label>Title</Label>
              <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Study Table with Drawer — Alpha 1" />
            </div>
            <div className="space-y-1">
              <Label>Description</Label>
              <Textarea required minLength={15} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Age, brand, defects if any, pickup location…" />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label>Type</Label>
                <Select value={intent} onChange={(e) => setIntent(e.target.value)}>
                  {MARKETPLACE_INTENTS.map((i) => <option key={i.value} value={i.value}>{i.label}</option>)}
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Category</Label>
                <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                  {MARKETPLACE_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Condition</Label>
                <Select value={condition} onChange={(e) => setCondition(e.target.value)}>
                  {ITEM_CONDITIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </Select>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {intent === "RENT" ? (
                <div className="space-y-1">
                  <Label>Rent / month (₹)</Label>
                  <Input type="number" required min={0} value={rentPerMonth} onChange={(e) => setRentPerMonth(e.target.value)} />
                </div>
              ) : intent !== "FREE" ? (
                <div className="space-y-1">
                  <Label>Price (₹)</Label>
                  <Input type="number" required min={0} value={price} onChange={(e) => setPrice(e.target.value)} />
                </div>
              ) : (
                <div className="flex items-end pb-2 text-xs font-medium text-emerald-600">Free giveaway (₹0)</div>
              )}
              <div className="space-y-1">
                <Label>City</Label>
                <Select value={cityId} onChange={(e) => setCityId(e.target.value)}>
                  {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Locality</Label>
                <Select value={localityId} onChange={(e) => setLocalityId(e.target.value)}>
                  {localities.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </Select>
              </div>
            </div>
            <div className="flex flex-wrap gap-5 text-xs">
              {intent !== "FREE" && (
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={negotiable} onChange={(e) => setNegotiable(e.target.checked)} />
                  Price is negotiable
                </label>
              )}
              <label className="flex items-center gap-2 font-medium text-amber-700 dark:text-amber-400">
                <input type="checkbox" checked={isLeavingCampus} onChange={(e) => setIsLeavingCampus(e.target.checked)} />
                Tag as Leaving Campus Sale
              </label>
            </div>
            {isLeavingCampus && (
              <div className="space-y-1 max-w-xs">
                <Label>Expected leaving date</Label>
                <Input type="date" value={leavingDate} onChange={(e) => setLeavingDate(e.target.value)} />
              </div>
            )}
            <FileUploadBox
              purpose="marketplace"
              accept="image/jpeg,image/png,image/webp"
              label="Upload item photograph"
              hint="JPEG, PNG, or WebP up to 5 MB"
              onUploaded={(file) => setImageUrls((prev) => [...prev, file.url])}
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
              <Button type="submit" isLoading={saving}>Publish Listing</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
