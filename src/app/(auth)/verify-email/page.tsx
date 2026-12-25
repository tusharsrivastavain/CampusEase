"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

function VerifyContent() {
  const sp = useSearchParams();
  const token = sp.get("token") || "";
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Verification token is missing.");
      return;
    }
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const json = await res.json();
        if (res.ok) {
          setStatus("ok");
          setMessage("Your email address has been verified.");
        } else {
          setStatus("error");
          setMessage(json?.error?.message || "Verification failed.");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("Network error while verifying email.");
      });
  }, [token]);

  return (
    <Card className="w-full max-w-md text-center shadow-sm">
      <CardHeader>
        <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary">
          {status === "loading" && <Loader2 className="h-6 w-6 animate-spin text-primary" />}
          {status === "ok" && <CheckCircle2 className="h-6 w-6 text-emerald-600" />}
          {status === "error" && <XCircle className="h-6 w-6 text-destructive" />}
        </div>
        <CardTitle>Email verification</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">{message || "Verifying your email link…"}</p>
        <Link href="/dashboard">
          <Button className="w-full">Go to Dashboard</Button>
        </Link>
      </CardContent>
    </Card>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="h-48 w-full max-w-md animate-pulse rounded-2xl bg-muted" />}>
      <VerifyContent />
    </Suspense>
  );
}
