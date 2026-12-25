"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Ban,
  BookOpen,
  Building2,
  CheckCircle2,
  Flag,
  History,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/feedback";
import { formatINR, formatRelativeTime } from "@/lib/utils";

type Tab = "overview" | "users" | "properties" | "resources" | "reports" | "audit";

interface Stats {
  usersCount: number;
  propertiesCount: number;
  pendingPropertiesCount: number;
  marketplaceCount: number;
  relocationCount: number;
  resourcesCount: number;
  pendingResourcesCount: number;
  openReportsCount: number;
  communityPostsCount: number;
}

interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  status: string;
  ownerVerified: boolean;
  roles: string[];
  createdAt: string;
}

interface AdminProperty {
  id: string;
  title: string;
  monthlyRent: number;
  status: string;
  verificationStatus: string;
  owner: { fullName: string; email: string };
  locality: { name: string };
}

interface AdminResource {
  id: string;
  title: string;
  resourceType: string;
  verificationStatus: string;
  subject: { subjectCode: string; subjectName: string };
  uploader: { fullName: string };
}

interface AdminReport {
  id: string;
  targetType: string;
  targetId: string;
  reason: string;
  details: string | null;
  status: string;
  createdAt: string;
  reporter: { fullName: string; email: string };
}

interface AuditEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
  actor: { fullName: string; email: string } | null;
}

export default function AdminDashboardPage() {
  const [tab, setTab] = useState<Tab>("overview");
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [properties, setProperties] = useState<AdminProperty[]>([]);
  const [resources, setResources] = useState<AdminResource[]>([]);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [o, u, p, r, rep, a] = await Promise.all([
        fetch("/api/admin/overview").then((x) => x.json()),
        fetch("/api/admin/users").then((x) => x.json()),
        fetch("/api/admin/properties").then((x) => x.json()),
        fetch("/api/admin/resources").then((x) => x.json()),
        fetch("/api/admin/reports").then((x) => x.json()),
        fetch("/api/admin/audit-logs").then((x) => x.json()),
      ]);
      if (o.ok) setStats(o.data.stats);
      if (u.ok) setUsers(u.data.users);
      if (p.ok) setProperties(p.data.items);
      if (r.ok) setResources(r.data.items);
      if (rep.ok) setReports(rep.data.reports);
      if (a.ok) setAuditLogs(a.data.logs);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function moderateUser(userId: string, body: Record<string, unknown>) {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...body }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error?.message || "Action failed.");
      return;
    }
    toast.success("User updated & audit log recorded.");
    loadAll();
  }

  async function moderateProperty(propertyId: string, action: string) {
    const res = await fetch("/api/admin/properties", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ propertyId, action }),
    });
    if (!res.ok) {
      toast.error("Action failed.");
      return;
    }
    toast.success("Property status updated.");
    loadAll();
  }

  async function moderateResource(resourceId: string, action: "APPROVE" | "REJECT") {
    const res = await fetch("/api/admin/resources", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resourceId, action }),
    });
    if (!res.ok) {
      toast.error("Action failed.");
      return;
    }
    toast.success(`Resource ${action === "APPROVE" ? "approved & published" : "rejected"}.`);
    loadAll();
  }

  async function updateReport(reportId: string, status: "RESOLVED" | "DISMISSED") {
    const res = await fetch("/api/admin/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId, status }),
    });
    if (res.ok) {
      toast.success(`Report marked ${status.toLowerCase()}.`);
      loadAll();
    }
  }

  const tabs: { id: Tab; label: string; icon: typeof Users; count?: number }[] = [
    { id: "overview", label: "Overview", icon: ShieldCheck },
    { id: "users", label: "Users", icon: Users, count: stats?.usersCount },
    {
      id: "properties",
      label: "Properties",
      icon: Building2,
      count: stats?.pendingPropertiesCount,
    },
    { id: "resources", label: "Resources", icon: BookOpen, count: stats?.pendingResourcesCount },
    { id: "reports", label: "Reports", icon: Flag, count: stats?.openReportsCount },
    { id: "audit", label: "Audit Logs", icon: History },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Admin & Moderation Console</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Verify owners, review listings, approve academic PDFs, handle reports, and inspect audit logs.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-border bg-card p-1.5">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
              {typeof t.count === "number" && t.count > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    active ? "bg-white/20 text-white" : "bg-secondary text-foreground"
                  }`}
                >
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full rounded-2xl" />
      ) : tab === "overview" && stats ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Users", value: stats.usersCount },
            { label: "Properties (Pending)", value: `${stats.propertiesCount} (${stats.pendingPropertiesCount})` },
            { label: "Academic PDFs (Pending)", value: `${stats.resourcesCount} (${stats.pendingResourcesCount})` },
            { label: "Open Reports", value: stats.openReportsCount },
            { label: "Marketplace Listings", value: stats.marketplaceCount },
            { label: "Relocation Posts", value: stats.relocationCount },
            { label: "Community Posts", value: stats.communityPostsCount },
          ].map((k) => (
            <Card key={k.label}>
              <CardHeader className="pb-2">
                <CardDescription>{k.label}</CardDescription>
                <CardTitle className="text-2xl font-bold">{k.value}</CardTitle>
              </CardHeader>
            </Card>
          ))}
        </div>
      ) : tab === "users" ? (
        <Card>
          <CardHeader>
            <CardTitle>User Management</CardTitle>
            <CardDescription>Verify property owners or suspend abusive accounts.</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2.5 pr-4 font-medium">User</th>
                  <th className="py-2.5 pr-4 font-medium">Roles</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-border/60 last:border-0">
                    <td className="py-3 pr-4">
                      <p className="font-semibold">{u.fullName}</p>
                      <p className="text-[11px] text-muted-foreground">{u.email}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex flex-wrap gap-1">
                        {u.roles.map((r) => (
                          <Badge key={r} variant="outline">{r}</Badge>
                        ))}
                        {u.ownerVerified && <Badge variant="success">Verified Owner</Badge>}
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge variant={u.status === "ACTIVE" ? "success" : "destructive"}>
                        {u.status}
                      </Badge>
                    </td>
                    <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                      {!u.ownerVerified && u.roles.includes("PROPERTY_OWNER") && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => moderateUser(u.id, { ownerVerified: true })}
                        >
                          Verify Owner
                        </Button>
                      )}
                      {u.status === "ACTIVE" ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive"
                          onClick={() => moderateUser(u.id, { status: "SUSPENDED" })}
                        >
                          <Ban className="h-3.5 w-3.5" /> Suspend
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => moderateUser(u.id, { status: "ACTIVE" })}
                        >
                          Restore
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      ) : tab === "properties" ? (
        <div className="space-y-3">
          {properties.map((p) => (
            <Card key={p.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold">{p.title}</p>
                    <Badge variant={p.verificationStatus === "VERIFIED" ? "success" : "warning"}>
                      {p.verificationStatus}
                    </Badge>
                    <Badge variant="outline">{p.status}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {p.locality.name} · {formatINR(p.monthlyRent)}/mo · Owner: {p.owner.fullName}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => moderateProperty(p.id, "VERIFY_AND_APPROVE")}
                    className="gap-1"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Verify & Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-destructive"
                    onClick={() => moderateProperty(p.id, "REJECT")}
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : tab === "resources" ? (
        <div className="space-y-3">
          {resources.map((r) => (
            <Card key={r.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold">{r.title}</p>
                    <Badge variant={r.verificationStatus === "VERIFIED" ? "success" : "warning"}>
                      {r.verificationStatus}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {r.subject.subjectCode} · {r.subject.subjectName} · Uploaded by {r.uploader.fullName}
                  </p>
                </div>
                <div className="flex gap-2">
                  {r.verificationStatus !== "VERIFIED" && (
                    <Button size="sm" onClick={() => moderateResource(r.id, "APPROVE")}>
                      Approve & Publish
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-destructive"
                    onClick={() => moderateResource(r.id, "REJECT")}
                  >
                    Reject
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : tab === "reports" ? (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <Card className="p-8 text-center text-xs text-muted-foreground">
              No reports in the queue.
            </Card>
          ) : (
            reports.map((rep) => (
              <Card key={rep.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="warning">{rep.targetType}</Badge>
                      <Badge variant="outline">{rep.status}</Badge>
                      <span className="text-[11px] text-muted-foreground">
                        {formatRelativeTime(rep.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm font-semibold">{rep.reason}</p>
                    {rep.details && <p className="text-xs text-muted-foreground">{rep.details}</p>}
                    <p className="text-[11px] text-muted-foreground">
                      Reported by {rep.reporter.fullName} ({rep.reporter.email})
                    </p>
                  </div>
                  {rep.status === "OPEN" && (
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => updateReport(rep.id, "RESOLVED")}>
                        Mark Resolved
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => updateReport(rep.id, "DISMISSED")}>
                        Dismiss
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Audit Logs</CardTitle>
            <CardDescription>Immutable trail of critical authentication & admin actions.</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">When</th>
                  <th className="py-2 pr-4 font-medium">Action</th>
                  <th className="py-2 pr-4 font-medium">Entity</th>
                  <th className="py-2 font-medium">Actor</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((l) => (
                  <tr key={l.id} className="border-b border-border/60 last:border-0">
                    <td className="py-2 pr-4 text-muted-foreground whitespace-nowrap">
                      {formatRelativeTime(l.createdAt)}
                    </td>
                    <td className="py-2 pr-4 font-mono text-[11px]">{l.action}</td>
                    <td className="py-2 pr-4">{l.entityType}</td>
                    <td className="py-2">{l.actor?.email || "system"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
