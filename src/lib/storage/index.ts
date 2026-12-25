import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { createClient } from "@supabase/supabase-js";
import { isSupabaseStorageConfigured } from "@/lib/env";
import { UploadPurpose } from "@/lib/security/upload";

export interface StoredFileResult {
  storageKey: string;
  provider: "local" | "supabase";
}

function getLocalUploadDir(): string {
  const configured = process.env.LOCAL_UPLOAD_DIR || "./storage/uploads";
  return path.resolve(process.cwd(), configured);
}

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("Supabase Storage credentials are not configured.");
  }
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

export async function saveUploadedFile(params: {
  buffer: Buffer;
  purpose: UploadPurpose;
  extension: string;
  mimeType: string;
}): Promise<StoredFileResult> {
  const key = `${params.purpose}/${crypto.randomUUID()}${params.extension}`;

  if (process.env.STORAGE_PROVIDER === "supabase" && isSupabaseStorageConfigured()) {
    const supabase = getSupabaseAdmin();
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || "campusease-uploads";
    const { error } = await supabase.storage.from(bucket).upload(key, params.buffer, {
      contentType: params.mimeType,
      upsert: false,
    });
    if (error) {
      throw new Error(`Storage upload failed: ${error.message}`);
    }
    return { storageKey: key, provider: "supabase" };
  }

  // Safe local private storage outside public/
  const uploadRoot = getLocalUploadDir();
  const fullPath = path.resolve(uploadRoot, key);
  if (!fullPath.startsWith(uploadRoot + path.sep)) {
    throw new Error("Invalid storage path.");
  }
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, params.buffer, { mode: 0o640 });
  return { storageKey: key, provider: "local" };
}

export async function readStoredFile(storageKey: string, provider: string): Promise<Buffer> {
  if (provider === "supabase" && isSupabaseStorageConfigured()) {
    const supabase = getSupabaseAdmin();
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || "campusease-uploads";
    const { data, error } = await supabase.storage.from(bucket).download(storageKey);
    if (error || !data) {
      throw new Error("File could not be retrieved from storage.");
    }
    return Buffer.from(await data.arrayBuffer());
  }

  const uploadRoot = getLocalUploadDir();
  const fullPath = path.resolve(uploadRoot, storageKey);
  if (!fullPath.startsWith(uploadRoot + path.sep)) {
    throw new Error("Invalid storage path.");
  }
  return fs.readFile(fullPath);
}
