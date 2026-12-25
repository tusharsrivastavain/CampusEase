"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { ACADEMIC_YEARS, BRANCHES_BY_COURSE, COURSE_OPTIONS } from "@/lib/constants";

interface CollegeRef {
  id: string;
  name: string;
  shortName: string | null;
}

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [accountType, setAccountType] = useState<"STUDENT" | "PROPERTY_OWNER">("STUDENT");
  const [course, setCourse] = useState<string>("B.Tech");
  const [branch, setBranch] = useState<string>("CSE");
  const [academicYear, setAcademicYear] = useState<string>("1");
  const [collegeId, setCollegeId] = useState<string>("");
  const [colleges, setColleges] = useState<CollegeRef[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devVerifyUrl, setDevVerifyUrl] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/reference")
      .then((r) => r.json())
      .then((json) => {
        if (json.ok && Array.isArray(json.data.colleges)) {
          setColleges(json.data.colleges);
        }
      })
      .catch(() => {});
  }, []);

  const branchOptions = BRANCHES_BY_COURSE[course] ?? ["General"];

  function handleCourseChange(nextCourse: string) {
    setCourse(nextCourse);
    const nextBranches = BRANCHES_BY_COURSE[nextCourse] ?? ["General"];
    setBranch(nextBranches[0] ?? "General");
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          password,
          accountType,
          ...(accountType === "STUDENT"
            ? {
                course,
                branch,
                academicYear: Number(academicYear),
                collegeId: collegeId || null,
              }
            : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        const fieldMsg = json?.error?.fields
          ? Object.values(json.error.fields).join(" ")
          : null;
        setError(fieldMsg || json?.error?.message || "Registration failed.");
        return;
      }

      if (json.data?.emailVerification?.devVerifyUrl) {
        setDevVerifyUrl(json.data.emailVerification.devVerifyUrl);
        toast.success("Account created! You are signed in.");
      } else {
        toast.success("Account created! Welcome to CampusEase.");
        window.location.assign("/dashboard");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-lg shadow-sm">
      <CardHeader className="space-y-1.5">
        <CardTitle className="text-xl">Create your CampusEase account</CardTitle>
        <CardDescription>
          Enter your course and year so your Academic Hub automatically shows matching study materials.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {devVerifyUrl ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-800 dark:text-emerald-300">
              <p className="font-semibold">Account created and signed in!</p>
              <p className="mt-1">
                Because <code className="rounded bg-black/10 px-1">RESEND_API_KEY</code> is not
                configured locally, no email was sent. You can verify your email using the link
                below anytime:
              </p>
              <Link
                href={devVerifyUrl.replace(/^https?:\/\/[^/]+/, "")}
                className="mt-2 block break-all font-medium underline"
              >
                Verify Email Now
              </Link>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Button className="w-full" onClick={() => window.location.assign("/dashboard")}>
                Go to Dashboard
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => window.location.assign("/academics")}
              >
                Open Academic Hub
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-400"
              >
                {error}
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="reg-name">Full name</Label>
                <Input
                  id="reg-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Verma"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-type">I am a</Label>
                <Select
                  id="reg-type"
                  value={accountType}
                  onChange={(e) =>
                    setAccountType(e.target.value as "STUDENT" | "PROPERTY_OWNER")
                  }
                >
                  <option value="STUDENT">Student</option>
                  <option value="PROPERTY_OWNER">Property Owner</option>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="reg-email">Email</Label>
                <Input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aarav@college.edu"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-phone">Phone (optional)</Label>
                <Input
                  id="reg-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 9876543210"
                />
              </div>
            </div>

            {accountType === "STUDENT" && (
              <div className="space-y-3 rounded-xl border border-border bg-secondary/40 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Academic Profile (for personalized PYQs & notes)
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-course">Course</Label>
                    <Select
                      id="reg-course"
                      value={course}
                      onChange={(e) => handleCourseChange(e.target.value)}
                    >
                      {COURSE_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-branch">Branch / Stream</Label>
                    <Select
                      id="reg-branch"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                    >
                      {branchOptions.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-year">Year / Semester</Label>
                    <Select
                      id="reg-year"
                      value={academicYear}
                      onChange={(e) => setAcademicYear(e.target.value)}
                    >
                      {ACADEMIC_YEARS.map((y) => (
                        <option key={y.value} value={String(y.value)}>
                          {y.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
                {colleges.length > 0 && (
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-college">College / Institute (optional)</Label>
                    <Select
                      id="reg-college"
                      value={collegeId}
                      onChange={(e) => setCollegeId(e.target.value)}
                    >
                      <option value="">Select your college</option>
                      {colleges.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.shortName ? `${c.shortName} — ` : ""}
                          {c.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="reg-password">Password</Label>
              <Input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars, upper, lower & number"
              />
            </div>
            <Button type="submit" className="w-full" isLoading={loading}>
              Create account
            </Button>
          </form>
        )}
        <p className="mt-5 text-center text-xs text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
