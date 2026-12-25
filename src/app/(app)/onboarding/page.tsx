"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { ACCOMMODATION_TYPES } from "@/lib/constants";

interface RefData {
  cities: { id: string; name: string; state: string }[];
  colleges: { id: string; cityId: string; name: string; shortName: string | null }[];
}

export default function OnboardingPage() {
  const router = useRouter();
  const [ref, setRef] = useState<RefData>({ cities: [], colleges: [] });
  const [cityId, setCityId] = useState("");
  const [collegeId, setCollegeId] = useState("");
  const [course, setCourse] = useState("B.Tech");
  const [branch, setBranch] = useState("Computer Science");
  const [academicYear, setAcademicYear] = useState("1");
  const [preferredAccommodation, setPreferredAccommodation] = useState("PG");
  const [monthlyBudget, setMonthlyBudget] = useState("12000");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/reference")
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) {
          setRef(json.data);
          const defaultCity = json.data.cities.find((c: { name: string }) =>
            c.name.includes("Greater Noida")
          );
          if (defaultCity) setCityId(defaultCity.id);
        }
      });
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cityId: cityId || null,
          collegeId: collegeId || null,
          course,
          branch,
          academicYear: Number(academicYear),
          preferredAccommodation,
          monthlyBudget: Number(monthlyBudget),
          onboardingCompleted: true,
        }),
      });
      if (!res.ok) {
        toast.error("Could not save preferences.");
        return;
      }
      toast.success("Profile ready! Welcome to CampusEase.");
      router.push("/dashboard");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Personalize your campus experience</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Tell us where you study and your rough budget so CampusEase surfaces relevant PGs, PYQs,
          and local tips.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Student Setup</CardTitle>
          <CardDescription>You can change all of these anytime from your Profile page.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ob-city">City</Label>
                <Select id="ob-city" value={cityId} onChange={(e) => setCityId(e.target.value)}>
                  <option value="">Select city</option>
                  {ref.cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}, {c.state}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ob-college">College / Institute</Label>
                <Select
                  id="ob-college"
                  value={collegeId}
                  onChange={(e) => setCollegeId(e.target.value)}
                >
                  <option value="">Select college</option>
                  {ref.colleges.map((c) => (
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
                <Label htmlFor="ob-course">Course</Label>
                <Input
                  id="ob-course"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  placeholder="B.Tech / BBA / MBA"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ob-branch">Branch</Label>
                <Input
                  id="ob-branch"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="CSE / IT / ECE"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ob-year">Academic year</Label>
                <Select
                  id="ob-year"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                >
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
                <Label htmlFor="ob-acc">Preferred accommodation</Label>
                <Select
                  id="ob-acc"
                  value={preferredAccommodation}
                  onChange={(e) => setPreferredAccommodation(e.target.value)}
                >
                  {ACCOMMODATION_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ob-budget">Monthly budget (₹)</Label>
                <Input
                  id="ob-budget"
                  type="number"
                  min={1000}
                  max={200000}
                  value={monthlyBudget}
                  onChange={(e) => setMonthlyBudget(e.target.value)}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => router.push("/dashboard")}>
                Skip for now
              </Button>
              <Button type="submit" isLoading={saving}>
                Save & continue
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
