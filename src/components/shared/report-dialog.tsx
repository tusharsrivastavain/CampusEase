"use client";

import { useState } from "react";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Label, Select, Textarea } from "@/components/ui/input";

type ReportTargetType =
  | "PROPERTY"
  | "MARKETPLACE_ITEM"
  | "RELOCATION_POST"
  | "ACADEMIC_RESOURCE"
  | "COMMUNITY_POST"
  | "COMMUNITY_COMMENT"
  | "USER";

const REASONS = [
  "Suspicious or fraudulent listing",
  "Incorrect rent / hidden brokerage",
  "Spam or irrelevant content",
  "Copyright concern",
  "Harassment or abusive behavior",
  "Duplicate or expired post",
];

export function ReportDialog({
  targetType,
  targetId,
  label = "Report",
  variant = "ghost",
}: {
  targetType: ReportTargetType;
  targetId: string;
  label?: string;
  variant?: "ghost" | "outline";
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REASONS[0]!);
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType, targetId, reason, details }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || "Please sign in to submit a report.");
        return;
      }
      toast.success("Report submitted. Our moderation team will review it shortly.");
      setDetails("");
      setOpen(false);
    } catch {
      toast.error("Network error while submitting report.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size="sm"
        onClick={() => setOpen(true)}
        className="text-muted-foreground hover:text-destructive"
      >
        <Flag className="h-3.5 w-3.5" />
        {label}
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Report this content"
        description="Help keep CampusEase safe and reliable for Greater Noida students."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="report-reason">Reason</Label>
            <Select
              id="report-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            >
              {REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="report-details">Additional details (optional)</Label>
            <Textarea
              id="report-details"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Share context so moderators can investigate quickly..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" isLoading={submitting}>
              Submit report
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
