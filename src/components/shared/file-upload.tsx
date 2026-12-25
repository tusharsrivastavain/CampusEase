"use client";

import { useState } from "react";
import { Loader2, UploadCloud, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function FileUploadBox({
  purpose,
  accept,
  label,
  hint,
  onUploaded,
  className,
}: {
  purpose: "avatar" | "property" | "marketplace" | "academic_pdf";
  accept: string;
  label: string;
  hint: string;
  onUploaded: (file: { id: string; url: string; originalName: string; sizeBytes: number }) => void;
  className?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadedName, setUploadedName] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("purpose", purpose);
      formData.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: formData });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || "Upload failed.");
        return;
      }
      setUploadedName(json.data.file.originalName);
      onUploaded(json.data.file);
      toast.success("File uploaded securely.");
    } catch {
      toast.error("Network error while uploading file.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  return (
    <label
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-input bg-secondary/40 px-4 py-6 text-center transition-colors hover:border-primary/60 hover:bg-accent/40",
        uploading && "pointer-events-none opacity-70",
        className
      )}
    >
      <input type="file" accept={accept} onChange={handleFileChange} className="sr-only" />
      {uploading ? (
        <Loader2 className="mb-2 h-6 w-6 animate-spin text-primary" />
      ) : (
        <UploadCloud className="mb-2 h-6 w-6 text-muted-foreground" />
      )}
      <span className="text-xs font-medium">{uploading ? "Validating & uploading…" : label}</span>
      <span className="mt-0.5 text-[11px] text-muted-foreground">{hint}</span>
      {uploadedName && (
        <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
          {uploadedName}
          <X
            className="h-3 w-3"
            onClick={(ev) => {
              ev.preventDefault();
              setUploadedName(null);
            }}
          />
        </span>
      )}
    </label>
  );
}
