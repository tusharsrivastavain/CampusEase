"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  BookOpen,
  Download,
  FileText,
  Pin,
  Search,
  Star,
  Upload,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState, Skeleton } from "@/components/ui/feedback";
import { FileUploadBox } from "@/components/shared/file-upload";
import { ReportDialog } from "@/components/shared/report-dialog";
import { ACADEMIC_RESOURCE_TYPES } from "@/lib/constants";
import { formatBytes, formatEnumLabel, formatRelativeTime } from "@/lib/utils";

interface ResourceItem {
  id: string;
  title: string;
  description: string | null;
  resourceType: string;
  examYear: number | null;
  fileSizeBytes: number;
  downloadsCount: number;
  avgRating: number | null;
  ratingsCount: number;
  verificationStatus: string;
  subject: { subjectCode: string; subjectName: string; semester: number; branch: string; university: { shortName: string | null; name: string } };
  uploader: { fullName: string };
}

interface Announcement {
  id: string;
  title: string;
  content: string;
  category: string;
  isPinned: boolean;
  createdAt: string;
  university: { shortName: string | null; name: string };
}

interface SubjectRef {
  id: string;
  subjectCode: string;
  subjectName: string;
  semester: number;
}

export default function AcademicsPage() {
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [subjects, setSubjects] = useState<SubjectRef[]>([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [semester, setSemester] = useState("");

  // Upload dialog
  const [uploadOpen, setUploadOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [resourceType, setResourceType] = useState("PYQ");
  const [examYear, setExamYear] = useState("2026");
  const [fileUrl, setFileUrl] = useState("");
  const [fileSizeBytes, setFileSizeBytes] = useState(0);
  const [copyrightAttested, setCopyrightAttested] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadResources = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (q.trim()) p.set("q", q.trim());
      if (type) p.set("type", type);
      if (semester) p.set("semester", semester);
      const res = await fetch(`/api/academics/resources?${p.toString()}`);
      const json = await res.json();
      if (json.ok) setResources(json.data.items);
    } finally {
      setLoading(false);
    }
  }, [q, type, semester]);

  useEffect(() => {
    Promise.all([
      fetch("/api/reference").then((r) => r.json()),
      fetch("/api/academics/announcements").then((r) => r.json()),
    ]).then(([rJson, aJson]) => {
      if (rJson.ok) {
        setSubjects(rJson.data.subjects);
        if (rJson.data.subjects[0]) setSubjectId(rJson.data.subjects[0].id);
      }
      if (aJson.ok) setAnnouncements(aJson.data.items);
    });
  }, []);

  useEffect(() => {
    const t = setTimeout(loadResources, 150);
    return () => clearTimeout(t);
  }, [loadResources]);

  async function submitResource(e: React.FormEvent) {
    e.preventDefault();
    if (!fileUrl) {
      toast.error("Please upload a PDF file first.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/academics/resources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId,
          title,
          description,
          resourceType,
          examYear: examYear ? Number(examYear) : null,
          fileUrl,
          fileSizeBytes,
          copyrightAttested,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || "Could not submit resource.");
        return;
      }
      toast.success("Submitted for admin verification! It will appear once approved.");
      setUploadOpen(false);
      setTitle("");
      setDescription("");
      setFileUrl("");
      setCopyrightAttested(false);
    } finally {
      setSubmitting(false);
    }
  }

  async function rateResource(id: string, rating: number) {
    const res = await fetch(`/api/academics/resources/${id}/rate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating }),
    });
    if (!res.ok) {
      toast.error("Please sign in to rate resources.");
      return;
    }
    toast.success("Thanks for rating!");
    loadResources();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Academic Resource Hub</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Verified PYQs, notes, lab manuals, and exam announcements. All uploads undergo staff review.
          </p>
        </div>
        <Button size="sm" onClick={() => setUploadOpen(true)} className="gap-1.5">
          <Upload className="h-3.5 w-3.5" /> Upload PDF Resource
        </Button>
      </div>

      {/* Announcements */}
      {announcements.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2">
          {announcements.slice(0, 2).map((a) => (
            <Card key={a.id} className="border-primary/20 bg-accent/20">
              <CardContent className="space-y-1.5 py-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {a.isPinned && <Pin className="h-3.5 w-3.5 text-primary" />}
                    <Badge variant="default">{a.category}</Badge>
                    <span className="text-[11px] font-medium text-muted-foreground">
                      {a.university.shortName || a.university.name}
                    </span>
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    {formatRelativeTime(a.createdAt)}
                  </span>
                </div>
                <p className="text-sm font-semibold">{a.title}</p>
                <p className="text-xs text-muted-foreground">{a.content}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardContent className="grid gap-3 pt-5 sm:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search subject name or code (e.g. BCS301)…"
              className="pl-9"
            />
          </div>
          <Select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">All material types</option>
            {ACADEMIC_RESOURCE_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </Select>
          <Select value={semester} onChange={(e) => setSemester(e.target.value)}>
            <option value="">All semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <option key={s} value={String(s)}>Semester {s}</option>
            ))}
          </Select>
        </CardContent>
      </Card>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-36 rounded-2xl" />)}
        </div>
      ) : resources.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="No verified resources match your filter"
          description="Try another subject code or upload legally shareable study notes."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {resources.map((r) => (
            <Card key={r.id}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="default">{formatEnumLabel(r.resourceType)}</Badge>
                    <Badge variant="outline">{r.subject.subjectCode}</Badge>
                    <Badge variant="secondary">Sem {r.subject.semester}</Badge>
                  </div>
                  <ReportDialog targetType="ACADEMIC_RESOURCE" targetId={r.id} label="Report" />
                </div>
                <CardTitle className="text-sm pt-1 flex items-start gap-2">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  {r.title}
                </CardTitle>
                <CardDescription>
                  {r.subject.subjectName} · {r.subject.university.shortName || r.subject.university.name}
                  {r.examYear ? ` · ${r.examYear}` : ""}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {r.description && (
                  <p className="text-xs text-muted-foreground line-clamp-2">{r.description}</p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <span>{formatBytes(r.fileSizeBytes)}</span>
                    <span>{r.downloadsCount} downloads</span>
                    <button
                      type="button"
                      onClick={() => rateResource(r.id, 5)}
                      className="inline-flex items-center gap-1 hover:text-amber-500 cursor-pointer"
                      title="Rate 5 stars"
                    >
                      <Star className="h-3.5 w-3.5 text-amber-500" />
                      {r.avgRating ?? "Rate"}
                    </button>
                  </div>
                  <a href={`/api/academics/resources/${r.id}/download`}>
                    <Button size="sm" variant="outline" className="gap-1.5">
                      <Download className="h-3.5 w-3.5" /> Download PDF
                    </Button>
                  </a>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Upload Dialog */}
      <Dialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        title="Upload Academic Resource (PDF)"
        description="Submitted resources enter moderation review before becoming visible to students."
      >
        <form onSubmit={submitResource} className="space-y-4">
          <div className="space-y-1">
            <Label>Subject</Label>
            <Select value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  Sem {s.semester} · {s.subjectCode} — {s.subjectName}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Resource Title</Label>
            <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., BCS301 End-Sem PYQ 2025" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Type</Label>
              <Select value={resourceType} onChange={(e) => setResourceType(e.target.value)}>
                {ACADEMIC_RESOURCE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Exam / Edition Year</Label>
              <Input type="number" min={2000} max={2035} value={examYear} onChange={(e) => setExamYear(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1">
            <Label>Short description</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <FileUploadBox
            purpose="academic_pdf"
            accept="application/pdf"
            label="Select PDF file"
            hint="Verified PDF only, max 10 MB"
            onUploaded={(f) => {
              setFileUrl(f.url);
              setFileSizeBytes(f.sizeBytes);
            }}
          />
          <label className="flex items-start gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              required
              checked={copyrightAttested}
              onChange={(e) => setCopyrightAttested(e.target.checked)}
              className="mt-0.5"
            />
            I confirm that this material is my original work, open/publicly shareable, or university-released paper and does not infringe copyright.
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setUploadOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={submitting}>Submit for Approval</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
