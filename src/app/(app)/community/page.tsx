"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowUp, MapPin, MessageCircle, Plus, Search, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState, Skeleton } from "@/components/ui/feedback";
import { ReportDialog } from "@/components/shared/report-dialog";
import { COMMUNITY_POST_TYPES } from "@/lib/constants";
import { formatEnumLabel, formatRelativeTime } from "@/lib/utils";

interface CommunityPostItem {
  id: string;
  type: string;
  title: string;
  body: string;
  tags: string[];
  upvotes: number;
  createdAt: string;
  author: { fullName: string; course: string | null; academicYear: number | null };
  locality: { name: string } | null;
  college: { shortName: string | null; name: string } | null;
  _count: { comments: number };
}

export default function CommunityPage() {
  const [posts, setPosts] = useState<CommunityPostItem[]>([]);
  const [localities, setLocalities] = useState<{ id: string; name: string }[]>([]);
  const [cities, setCities] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [localityId, setLocalityId] = useState("");

  // New post dialog
  const [open, setOpen] = useState(false);
  const [cityId, setCityId] = useState("");
  const [postLocId, setPostLocId] = useState("");
  const [postType, setPostType] = useState("DISCUSSION");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (q.trim()) p.set("q", q.trim());
      if (type) p.set("type", type);
      if (localityId) p.set("localityId", localityId);
      const res = await fetch(`/api/community/posts?${p.toString()}`);
      const json = await res.json();
      if (json.ok) setPosts(json.data.items);
    } finally {
      setLoading(false);
    }
  }, [q, type, localityId]);

  useEffect(() => {
    fetch("/api/reference")
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) {
          setCities(json.data.cities);
          setLocalities(json.data.localities);
          const gn = json.data.cities.find((c: { name: string }) => c.name.includes("Greater Noida"));
          if (gn) setCityId(gn.id);
        }
      });
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 150);
    return () => clearTimeout(t);
  }, [load]);

  async function createPost(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 6);
      const res = await fetch("/api/community/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cityId,
          localityId: postLocId || null,
          type: postType,
          title,
          body,
          tags,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || "Please sign in to post.");
        return;
      }
      toast.success("Post published to the community!");
      setOpen(false);
      setTitle("");
      setBody("");
      setTagsText("");
      load();
    } finally {
      setSubmitting(false);
    }
  }

  async function upvote(id: string) {
    const res = await fetch(`/api/community/posts/${id}`, { method: "POST" });
    if (!res.ok) {
      toast.error("Sign in to upvote helpful tips.");
      return;
    }
    const json = await res.json();
    if (json.ok) {
      setPosts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, upvotes: json.data.post.upvotes } : p))
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Student Community & City Guide</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Local food spots, Aqua Line metro hacks, printing shops & peer Q&A across Greater Noida.
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)} className="gap-1.5">
          <Plus className="h-4 w-4" /> Start Discussion
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="grid gap-3 pt-5 sm:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search food, metro, print shops…"
              className="pl-9"
            />
          </div>
          <Select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">All topics</option>
            {COMMUNITY_POST_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </Select>
          <Select value={localityId} onChange={(e) => setLocalityId(e.target.value)}>
            <option value="">All localities</option>
            {localities.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </Select>
        </CardContent>
      </Card>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No posts yet"
          description="Share a helpful Greater Noida recommendation or ask a question."
        />
      ) : (
        <div className="space-y-4">
          {posts.map((p) => (
            <Card key={p.id}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="default">{formatEnumLabel(p.type)}</Badge>
                    {p.locality && (
                      <Badge variant="outline">
                        <MapPin className="h-3 w-3" /> {p.locality.name}
                      </Badge>
                    )}
                    {p.college?.shortName && (
                      <Badge variant="secondary">{p.college.shortName}</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-muted-foreground">
                      {formatRelativeTime(p.createdAt)}
                    </span>
                    <ReportDialog targetType="COMMUNITY_POST" targetId={p.id} />
                  </div>
                </div>
                <CardTitle className="text-base pt-1">
                  <Link href={`/community/${p.id}`} className="hover:text-primary">
                    {p.title}
                  </Link>
                </CardTitle>
                <CardDescription>
                  Posted by {p.author.fullName}
                  {p.author.course ? ` · ${p.author.course}` : ""}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                  {p.body}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <div className="flex flex-wrap gap-1.5">
                    {p.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => upvote(p.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 hover:border-primary hover:text-primary cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" /> {p.upvotes}
                    </button>
                    <Link
                      href={`/community/${p.id}`}
                      className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> {p._count.comments} replies
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen} title="Start a Community Post">
        <form onSubmit={createPost} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Topic</Label>
              <Select value={postType} onChange={(e) => setPostType(e.target.value)}>
                {COMMUNITY_POST_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Locality (optional)</Label>
              <Select value={postLocId} onChange={(e) => setPostLocId(e.target.value)}>
                <option value="">General Greater Noida</option>
                {localities.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </Select>
            </div>
          </div>
          <div className="space-y-1">
            <Label>City</Label>
            <Select value={cityId} onChange={(e) => setCityId(e.target.value)}>
              {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Title</Label>
            <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>Details</Label>
            <Textarea required minLength={15} value={body} onChange={(e) => setBody(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>Tags (comma separated)</Label>
            <Input value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="food, jagat-farm, metro" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={submitting}>Publish Post</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
