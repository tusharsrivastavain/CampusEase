"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { ACCOMMODATION_TYPES } from "@/lib/constants";

export default function NewRelocationPostPage() {
  const router = useRouter();
  const [cities, setCities] = useState<{ id: string; name: string }[]>([]);
  const [localities, setLocalities] = useState<{ id: string; name: string }[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [addressHint, setAddressHint] = useState("");
  const [accommodationType, setAccommodationType] = useState("PG");
  const [cityId, setCityId] = useState("");
  const [localityId, setLocalityId] = useState("");
  const [vacancyDate, setVacancyDate] = useState("2027-02-01");
  const [currentMonthlyRent, setCurrentMonthlyRent] = useState("7000");
  const [securityDeposit, setSecurityDeposit] = useState("7000");
  const [furnitureAvailable, setFurnitureAvailable] = useState(false);
  const [furnitureDetails, setFurnitureDetails] = useState("");
  const [ownerApprovalStatus, setOwnerApprovalStatus] = useState("NOT_REQUESTED");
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
      const res = await fetch("/api/relocation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          addressHint,
          accommodationType,
          cityId,
          localityId,
          vacancyDate,
          currentMonthlyRent: Number(currentMonthlyRent),
          securityDeposit: Number(securityDeposit),
          furnitureAvailable,
          furnitureDetails: furnitureAvailable ? furnitureDetails : null,
          ownerApprovalStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || "Could not post vacancy.");
        return;
      }
      toast.success("Relocation post published!");
      router.push("/relocation");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Announce Vacating Accommodation</h1>
        <p className="text-sm text-muted-foreground">
          Find a replacement tenant smoothly and clearly share your owner approval status.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Room Transfer Details</CardTitle>
          <CardDescription>
            Be transparent about deposit rules and whether your landlord has approved a replacement.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1">
              <Label>Title</Label>
              <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Replacement needed for single room near NIET" />
            </div>
            <div className="space-y-1">
              <Label>Description</Label>
              <Textarea required minLength={15} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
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
              <div className="space-y-1">
                <Label>Type</Label>
                <Select value={accommodationType} onChange={(e) => setAccommodationType(e.target.value)}>
                  {ACCOMMODATION_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Landmark / Address hint (avoid exposing full private flat number publicly)</Label>
              <Input required value={addressHint} onChange={(e) => setAddressHint(e.target.value)} placeholder="Near Alpha 1 Metro Gate 2" />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label>Vacancy Date</Label>
                <Input type="date" required value={vacancyDate} onChange={(e) => setVacancyDate(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Current Rent (₹/mo)</Label>
                <Input type="number" required value={currentMonthlyRent} onChange={(e) => setCurrentMonthlyRent(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Deposit (₹)</Label>
                <Input type="number" required value={securityDeposit} onChange={(e) => setSecurityDeposit(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Owner Approval Status</Label>
              <Select value={ownerApprovalStatus} onChange={(e) => setOwnerApprovalStatus(e.target.value)}>
                <option value="NOT_REQUESTED">Not requested yet (student enquiry only)</option>
                <option value="PENDING_OWNER_APPROVAL">Pending owner approval</option>
                <option value="OWNER_APPROVED">Owner approved replacement</option>
              </Select>
            </div>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={furnitureAvailable} onChange={(e) => setFurnitureAvailable(e.target.checked)} />
              Furniture / essentials available for incoming student
            </label>
            {furnitureAvailable && (
              <Input
                value={furnitureDetails}
                onChange={(e) => setFurnitureDetails(e.target.value)}
                placeholder="e.g., Mattress, study chair, buckets available at ₹800"
              />
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
              <Button type="submit" isLoading={saving}>Publish Vacancy</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
