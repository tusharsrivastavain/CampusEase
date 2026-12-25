"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { MessageSquare, Send } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState, Skeleton } from "@/components/ui/feedback";
import { formatINR, formatRelativeTime } from "@/lib/utils";

interface PropEnq {
  id: string;
  message: string;
  ownerReply: string | null;
  createdAt: string;
  property: { id: string; title: string; ownerId: string; monthlyRent: number };
  sender: { id: string; fullName: string; email: string };
}

interface MktEnq {
  id: string;
  message: string;
  offeredPrice: number | null;
  sellerReply: string | null;
  createdAt: string;
  item: { id: string; title: string; sellerId: string; price: number; intent: string };
  sender: { id: string; fullName: string; email: string };
}

export default function MessagesPage() {
  const [meId, setMeId] = useState<string | null>(null);
  const [propEnqs, setPropEnqs] = useState<PropEnq[]>([]);
  const [mktEnqs, setMktEnqs] = useState<MktEnq[]>([]);
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const [meRes, msgRes] = await Promise.all([fetch("/api/auth/me"), fetch("/api/messages")]);
      const meJson = await meRes.json();
      const msgJson = await msgRes.json();
      if (meJson.ok) setMeId(meJson.data.user?.id ?? null);
      if (msgJson.ok) {
        setPropEnqs(msgJson.data.propertyEnquiries);
        setMktEnqs(msgJson.data.marketplaceEnquiries);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function sendReply(kind: "property" | "marketplace", enquiryId: string) {
    const reply = (replies[enquiryId] || "").trim();
    if (reply.length < 2) return;
    const res = await fetch("/api/messages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, enquiryId, reply }),
    });
    if (!res.ok) {
      toast.error("Could not send reply.");
      return;
    }
    toast.success("Reply sent.");
    setReplies((prev) => ({ ...prev, [enquiryId]: "" }));
    load();
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-36 w-full" />
      </div>
    );
  }

  const total = propEnqs.length + mktEnqs.length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Messages & Enquiries</h1>
        <p className="text-sm text-muted-foreground">
          Your accommodation enquiries and marketplace price negotiations in one place.
        </p>
      </div>

      {total === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-5 w-5" />}
          title="No enquiries yet"
          description="When you contact a property owner or negotiate on a marketplace listing, conversations appear here."
          action={
            <Link href="/accommodation">
              <Button size="sm">Browse Stays</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {propEnqs.map((e) => {
            const isOwner = meId === e.property.ownerId;
            return (
              <Card key={e.id}>
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="default">Accommodation</Badge>
                      <Link
                        href={`/accommodation/${e.property.id}`}
                        className="text-sm font-semibold hover:text-primary"
                      >
                        {e.property.title}
                      </Link>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {formatRelativeTime(e.createdAt)}
                    </span>
                  </div>
                  <CardDescription>
                    From {e.sender.fullName} · {formatINR(e.property.monthlyRent)}/mo
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="rounded-xl bg-secondary/60 px-3 py-2 text-xs">{e.message}</p>
                  {e.ownerReply ? (
                    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-xs">
                      <span className="font-semibold">Owner reply: </span>
                      {e.ownerReply}
                    </div>
                  ) : isOwner ? (
                    <div className="flex gap-2">
                      <Input
                        placeholder="Write your reply…"
                        value={replies[e.id] ?? ""}
                        onChange={(ev) => setReplies({ ...replies, [e.id]: ev.target.value })}
                      />
                      <Button size="sm" onClick={() => sendReply("property", e.id)} className="gap-1">
                        <Send className="h-3.5 w-3.5" /> Reply
                      </Button>
                    </div>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">Awaiting owner reply…</p>
                  )}
                </CardContent>
              </Card>
            );
          })}

          {mktEnqs.map((e) => {
            const isSeller = meId === e.item.sellerId;
            return (
              <Card key={e.id}>
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="info">Marketplace</Badge>
                      <Link
                        href={`/marketplace/${e.item.id}`}
                        className="text-sm font-semibold hover:text-primary"
                      >
                        {e.item.title}
                      </Link>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {formatRelativeTime(e.createdAt)}
                    </span>
                  </div>
                  <CardDescription>
                    From {e.sender.fullName}
                    {e.offeredPrice != null ? ` · Offer: ${formatINR(e.offeredPrice)}` : ""}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="rounded-xl bg-secondary/60 px-3 py-2 text-xs">{e.message}</p>
                  {e.sellerReply ? (
                    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-xs">
                      <span className="font-semibold">Seller reply: </span>
                      {e.sellerReply}
                    </div>
                  ) : isSeller ? (
                    <div className="flex gap-2">
                      <Input
                        placeholder="Write your reply…"
                        value={replies[e.id] ?? ""}
                        onChange={(ev) => setReplies({ ...replies, [e.id]: ev.target.value })}
                      />
                      <Button
                        size="sm"
                        onClick={() => sendReply("marketplace", e.id)}
                        className="gap-1"
                      >
                        <Send className="h-3.5 w-3.5" /> Reply
                      </Button>
                    </div>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">Awaiting seller reply…</p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
