"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/feedback";
import { ACCOMMODATION_TYPES } from "@/lib/constants";

interface ProfileData {
  email: string;
  fullName: string;
  phone: string | null;
  cityId: string | null;
  collegeId: string | null;
  course: string | null;
  branch: string | null;
  academicYear: number | null;
  preferredAccommodation: string | null;
  monthlyBudget: number | null;
  emailVerified: boolean;
  ownerVerified: boolean;
  roles: string[];
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [cities, setCities] = useState<{ id: string; name: string }[]>([]);
  const [colleges, setColleges] = useState<{ id: string; name: string; shortName: string | null }[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/profile").then((r) => r.json()),
      fetch("/api/reference").then((r) => r.json()),
    ])
      .then(([pJson, rJson]) => {
        if (pJson.ok) setProfile(pJson.data.profile);
        if (rJson.ok) {
          setCities(rJson.data.cities);
          setColleges(rJson.data.colleges);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: profile.fullName,
          phone: profile.phone ?? "",
          cityId: profile.cityId,
          collegeId: profile.collegeId,
          course: profile.course,
          branch: profile.branch,
          academicYear: profile.academicYear,
          preferredAccommodation: profile.preferredAccommodation,
          monthlyBudget: profile.monthlyBudget,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to update profile.");
        return;
      }
      toast.success("Profile updated successfully.");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !profile) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Profile & Settings</h1>
          <p className="text-sm text-muted-foreground">{profile.email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {profile.roles.map((r) => (
            <Badge key={r} variant="default">
              {r.replace("_", " ")}
            </Badge>
          ))}
          {profile.ownerVerified && (
            <Badge variant="success">
              <ShieldCheck className="h-3 w-3" /> Verified Owner
            </Badge>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Personal & Academic Details</CardTitle>
          <CardDescription>
            Role privileges and verification badges are strictly managed by administrators.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Full name</Label>
                <Input
                  value={profile.fullName}
                  onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Phone number</Label>
                <Input
                  value={profile.phone ?? ""}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  placeholder="+91 9876543210"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>City</Label>
                <Select
                  value={profile.cityId ?? ""}
                  onChange={(e) => setProfile({ ...profile, cityId: e.target.value || null })}
                >
                  <option value="">Select city</option>
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>College</Label>
                <Select
                  value={profile.collegeId ?? ""}
                  onChange={(e) => setProfile({ ...profile, collegeId: e.target.value || null })}
                >
                  <option value="">Select college</option>
                  {colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.shortName ? `${c.shortName} — ` : ""}
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Course</Label>
                <Input
                  value={profile.course ?? ""}
                  onChange={(e) => setProfile({ ...profile, course: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Branch</Label>
                <Input
                  value={profile.branch ?? ""}
                  onChange={(e) => setProfile({ ...profile, branch: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Academic Year</Label>
                <Select
                  value={String(profile.academicYear ?? "")}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      academicYear: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                >
                  <option value="">Select</option>
                  {[1, 2, 3, 4, 5].map((y) => (
                    <option key={y} value={String(y)}>
                      Year {y}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Preferred Accommodation</Label>
                <Select
                  value={profile.preferredAccommodation ?? ""}
                  onChange={(e) =>
                    setProfile({ ...profile, preferredAccommodation: e.target.value || null })
                  }
                >
                  <option value="">No preference</option>
                  {ACCOMMODATION_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Target Monthly Budget (₹)</Label>
                <Input
                  type="number"
                  value={profile.monthlyBudget ?? ""}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      monthlyBudget: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" isLoading={saving}>
                Save changes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
