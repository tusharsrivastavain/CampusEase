"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Pause, Play, Plus, Trash2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { FileUploadBox } from "@/components/shared/file-upload";
import { ACCOMMODATION_TYPES, AMENITY_OPTIONS } from "@/lib/constants";
import { formatINR } from "@/lib/utils";

interface OwnerProp {
  id: string;
  title: string;
  monthlyRent: number;
  status: string;
  verificationStatus: string;
  locality: { name: string };
  _count: { enquiries: number };
}

export default function OwnerDashboardPage() {
  const [listings, setListings] = useState<OwnerProp[]>([]);
  const [cities, setCities] = useState<{ id: string; name: string }[]>([]);
  const [localities, setLocalities] = useState<{ id: string; name: string; cityId: string }[]>([]);
  const [colleges, setColleges] = useState<{ id: string; name: string; shortName: string | null }[]>([]);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Create form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [accommodationType, setAccommodationType] = useState("PG");
  const [cityId, setCityId] = useState("");
  const [localityId, setLocalityId] = useState("");
  const [nearestCollegeId, setNearestCollegeId] = useState("");
  const [address, setAddress] = useState("");
  const [monthlyRent, setMonthlyRent] = useState("7500");
  const [securityDeposit, setSecurityDeposit] = useState("7500");
  const [brokerageAmount, setBrokerageAmount] = useState("0");
  const [electricityCharges, setElectricityCharges] = useState("₹8/unit");
  const [genderPreference, setGenderPreference] = useState("ANY");
  const [furnishing, setFurnishing] = useState("FURNISHED");
  const [sharingCapacity, setSharingCapacity] = useState("2");
  const [availableFrom, setAvailableFrom] = useState("2027-01-15");
  const [foodAvailable, setFoodAvailable] = useState(true);
  const [wifiAvailable, setWifiAvailable] = useState(true);
  const [amenities, setAmenities] = useState<string[]>(["High-speed Wi-Fi", "RO Drinking Water"]);
  const [imageUrls, setImageUrls] = useState<string[]>([]);

  const load = useCallback(async () => {
    const [pRes, rRes] = await Promise.all([
      fetch("/api/properties?mine=true"),
      fetch("/api/reference"),
    ]);
    const pJson = await pRes.json();
    const rJson = await rRes.json();
    if (pJson.ok) setListings(pJson.data.items);
    if (rJson.ok) {
      setCities(rJson.data.cities);
      setLocalities(rJson.data.localities);
      setColleges(rJson.data.colleges);
      const gn = rJson.data.cities.find((c: { name: string }) => c.name.includes("Greater Noida"));
      if (gn) setCityId((prev) => prev || gn.id);
      if (rJson.data.localities[0]) {
        setLocalityId((prev) => prev || rJson.data.localities[0].id);
      }
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function createProperty(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/properties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          accommodationType,
          cityId,
          localityId,
          nearestCollegeId: nearestCollegeId || null,
          address,
          monthlyRent: Number(monthlyRent),
          securityDeposit: Number(securityDeposit),
          brokerageAmount: Number(brokerageAmount),
          electricityCharges,
          genderPreference,
          furnishing,
          sharingCapacity: Number(sharingCapacity),
          availableFrom,
          foodAvailable,
          wifiAvailable,
          amenities,
          imageUrls,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(
          json?.error?.message ||
            "Only Property Owner or Admin accounts can create property listings."
        );
        return;
      }
      toast.success("Property submitted for review! It will be verified by staff.");
      setOpen(false);
      setTitle("");
      setDescription("");
      setAddress("");
      setImageUrls([]);
      load();
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(id: string, current: string) {
    const next = current === "ACTIVE" ? "PAUSED" : "ACTIVE";
    const res = await fetch(`/api/properties/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) {
      toast.success(`Listing ${next === "PAUSED" ? "paused" : "resumed"}.`);
      load();
    }
  }

  async function deleteListing(id: string) {
    if (!confirm("Delete this property listing permanently?")) return;
    const res = await fetch(`/api/properties/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Listing deleted.");
      load();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Property Owner Studio</h1>
          <p className="text-sm text-muted-foreground">
            Create, pause, and manage your student accommodation listings.
          </p>
        </div>
        <Button onClick={() => setOpen(true)} className="gap-1.5">
          <Plus className="h-4 w-4" /> New Listing
        </Button>
      </div>

      {listings.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-sm font-medium">You haven&apos;t listed any properties yet.</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Note: Property creation requires a Property Owner or Admin role.
          </p>
          <Button className="mt-4" size="sm" onClick={() => setOpen(true)}>
            Create your first listing
          </Button>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((p) => (
            <Card key={p.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-sm line-clamp-1">
                    <Link href={`/accommodation/${p.id}`} className="hover:text-primary">
                      {p.title}
                    </Link>
                  </CardTitle>
                  <Badge variant={p.verificationStatus === "VERIFIED" ? "success" : "warning"}>
                    {p.verificationStatus}
                  </Badge>
                </div>
                <CardDescription>
                  {p.locality.name} · {formatINR(p.monthlyRent)}/mo · {p._count.enquiries} enquiries
                </CardDescription>
              </CardHeader>
              <CardContent className="flex items-center justify-between pt-2">
                <Badge variant="outline">{p.status}</Badge>
                <div className="flex gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toggleStatus(p.id, p.status)}
                    title={p.status === "ACTIVE" ? "Pause" : "Resume"}
                  >
                    {p.status === "ACTIVE" ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5" />
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => deleteListing(p.id)}
                    className="text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Add Property Listing"
        description="Listings remain Unverified until reviewed by CampusEase staff."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={createProperty} className="space-y-4">
          <div className="space-y-1">
            <Label>Property Title</Label>
            <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Green Nest Boys PG — Knowledge Park 3" />
          </div>
          <div className="space-y-1">
            <Label>Description</Label>
            <Textarea required minLength={20} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe room size, rules, meal timings, and nearby landmarks…" />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label>Type</Label>
              <Select value={accommodationType} onChange={(e) => setAccommodationType(e.target.value)}>
                {ACCOMMODATION_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </Select>
            </div>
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
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Complete Address</Label>
              <Input required value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Nearest College</Label>
              <Select value={nearestCollegeId} onChange={(e) => setNearestCollegeId(e.target.value)}>
                <option value="">Optional</option>
                {colleges.map((c) => (
                  <option key={c.id} value={c.id}>{c.shortName || c.name}</option>
                ))}
              </Select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="space-y-1">
              <Label>Rent (₹/mo)</Label>
              <Input type="number" required value={monthlyRent} onChange={(e) => setMonthlyRent(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Deposit (₹)</Label>
              <Input type="number" required value={securityDeposit} onChange={(e) => setSecurityDeposit(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Brokerage (₹)</Label>
              <Input type="number" value={brokerageAmount} onChange={(e) => setBrokerageAmount(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Sharing</Label>
              <Input type="number" min={1} max={8} value={sharingCapacity} onChange={(e) => setSharingCapacity(e.target.value)} />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="space-y-1">
              <Label>Electricity</Label>
              <Input required value={electricityCharges} onChange={(e) => setElectricityCharges(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Gender</Label>
              <Select value={genderPreference} onChange={(e) => setGenderPreference(e.target.value)}>
                <option value="ANY">Any</option>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Furnishing</Label>
              <Select value={furnishing} onChange={(e) => setFurnishing(e.target.value)}>
                <option value="FURNISHED">Furnished</option>
                <option value="SEMI_FURNISHED">Semi-Furnished</option>
                <option value="UNFURNISHED">Unfurnished</option>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Available From</Label>
              <Input type="date" required value={availableFrom} onChange={(e) => setAvailableFrom(e.target.value)} />
            </div>
          </div>
          <div className="flex flex-wrap gap-4 text-xs">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={foodAvailable} onChange={(e) => setFoodAvailable(e.target.checked)} />
              Food included
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={wifiAvailable} onChange={(e) => setWifiAvailable(e.target.checked)} />
              Wi-Fi available
            </label>
          </div>
          <div className="space-y-1.5">
            <Label>Amenities</Label>
            <div className="flex flex-wrap gap-1.5">
              {AMENITY_OPTIONS.slice(0, 10).map((a) => {
                const selected = amenities.includes(a);
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() =>
                      setAmenities((prev) =>
                        selected ? prev.filter((x) => x !== a) : [...prev, a]
                      )
                    }
                    className={`rounded-full border px-2.5 py-1 text-[11px] cursor-pointer ${
                      selected ? "border-primary bg-primary/10 text-primary" : "border-border"
                    }`}
                  >
                    {a}
                  </button>
                );
              })}
            </div>
          </div>
          <FileUploadBox
            purpose="property"
            accept="image/jpeg,image/png,image/webp"
            label="Upload property photo"
            hint="JPEG, PNG, or WebP up to 5 MB"
            onUploaded={(file) => setImageUrls((prev) => [...prev, file.url])}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={saving}>Submit Listing</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
