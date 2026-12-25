import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { AppError, jsonError, jsonOk } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/rbac";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { UploadPurpose, validateUploadBuffer } from "@/lib/security/upload";
import { saveUploadedFile } from "@/lib/storage";

const ALLOWED_PURPOSES = new Set<UploadPurpose>([
  "avatar",
  "property",
  "marketplace",
  "academic_pdf",
]);

export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, "uploads:create", 25, 60_000);
    const user = await requireAuth(req);

    const formData = await req.formData();
    const file = formData.get("file");
    const rawPurpose = String(formData.get("purpose") || "marketplace") as UploadPurpose;

    if (!ALLOWED_PURPOSES.has(rawPurpose)) {
      throw new AppError("Invalid upload purpose.", 400, "INVALID_PURPOSE");
    }
    if (!(file instanceof File)) {
      throw new AppError("Please select a file to upload.", 400, "MISSING_FILE");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const validation = validateUploadBuffer(buffer, file.name, file.type, rawPurpose);
    if (!validation.ok) {
      throw new AppError(validation.error, 400, "INVALID_FILE");
    }

    const stored = await saveUploadedFile({
      buffer,
      purpose: rawPurpose,
      extension: validation.file.extension,
      mimeType: validation.file.mimeType,
    });

    const record = await db.uploadedFile.create({
      data: {
        ownerId: user.id,
        originalName: validation.file.safeOriginalName,
        storageKey: stored.storageKey,
        provider: stored.provider,
        mimeType: validation.file.mimeType,
        sizeBytes: validation.file.sizeBytes,
        purpose: rawPurpose,
        isPublic: rawPurpose !== "academic_pdf",
      },
    });

    return jsonOk(
      {
        file: {
          id: record.id,
          url: `/api/uploads/${record.id}`,
          mimeType: record.mimeType,
          sizeBytes: record.sizeBytes,
          originalName: record.originalName,
        },
      },
      201
    );
  } catch (err) {
    return jsonError(err);
  }
}
