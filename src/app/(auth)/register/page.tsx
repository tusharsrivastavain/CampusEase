"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [accountType, setAccountType] = useState<"STUDENT" | "PROPERTY_OWNER">("STUDENT");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devVerifyUrl, setDevVerifyUrl] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, phone, password, accountType }),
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
        toast.info("Account created! Email provider is unconfigured in dev — verify link shown below.");
      } else {
        toast.success("Account created! Let's complete your profile.");
        router.push("/onboarding");
        router.refresh();
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md shadow-sm">
      <CardHeader className="space-y-1.5">
        <CardTitle className="text-xl">Create your CampusEase account</CardTitle>
        <CardDescription>Join Greater Noida&apos;s student support ecosystem.</CardDescription>
      </CardHeader>
      <CardContent>
        {devVerifyUrl ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-800 dark:text-emerald-300">
              <p className="font-semibold">Account created successfully!</p>
              <p className="mt-1">
                Because <code className="rounded bg-black/10 px-1">RESEND_API_KEY</code> is not
                configured in local development, no email was sent. You can verify your email using
                the link below:
              </p>
              <Link
                href={devVerifyUrl.replace(/^https?:\/\/[^/]+/, "")}
                className="mt-2 block break-all font-medium underline"
              >
                Verify Email Now
              </Link>
            </div>
            <Button className="w-full" onClick={() => router.push("/onboarding")}>
              Continue to Onboarding
            </Button>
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
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="reg-phone">Phone (optional)</Label>
                <Input
                  id="reg-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 9876543210"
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
