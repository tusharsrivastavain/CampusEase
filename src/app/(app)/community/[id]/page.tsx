"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, MapPin, Send } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/feedback";
import { formatEnumLabel, formatRelativeTime } from "@/lib/utils";

interface PostDetail {
  id: string;
  type: string;
  title: string;
  body: string;
  tags: string[];
  upvotes: number;
  createdAt: string;
  author: { fullName: string; course: string | null };
  locality: { name: string } | null;
  comments: {
    id: string;
    body: string;
    createdAt: string;
    author: { fullName: string; course: string | null };
  }[];
}

export default function CommunityThreadPage() {
  const { id } = useParams<{ id: string }>();
  const [post, setPost] = useState<PostDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/community/posts/${id}`);
      const json = await res.json();
      if (json.ok) setPost(json.data.post);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function addComment(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch(`/api/community/posts/${id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: reply }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || "Please sign in to comment.");
        return;
      }
      toast.success("Reply added.");
      setReply("");
      load();
    } finally {
      setSending(false);
    }
  }

  if (loading) return <Skeleton className="h-64 w-full rounded-2xl" />;
  if (!post) return <Card className="p-8 text-center text-sm">Discussion not found.</Card>;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/community" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Community
      </Link>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap gap-2">
            <Badge>{formatEnumLabel(post.type)}</Badge>
            {post.locality && (
              <Badge variant="outline">
                <MapPin className="h-3 w-3" /> {post.locality.name}
              </Badge>
            )}
          </div>
          <CardTitle className="text-xl pt-1">{post.title}</CardTitle>
          <CardDescription>
            {post.author.fullName} · {formatRelativeTime(post.createdAt)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed whitespace-pre-line">{post.body}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Replies ({post.comments.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {post.comments.map((c) => (
            <div key={c.id} className="rounded-xl border border-border p-3.5 text-xs">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="font-semibold text-foreground">{c.author.fullName}</span>
                <span>{formatRelativeTime(c.createdAt)}</span>
              </div>
              <p className="mt-1.5 leading-relaxed">{c.body}</p>
            </div>
          ))}

          <form onSubmit={addComment} className="space-y-2 border-t border-border pt-4">
            <Textarea
              required
              minLength={2}
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder="Share a helpful reply or local tip…"
            />
            <div className="flex justify-end">
              <Button type="submit" size="sm" isLoading={sending} className="gap-1.5">
                <Send className="h-3.5 w-3.5" /> Post reply
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
