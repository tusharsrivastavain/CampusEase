import { NextRequest } from "next/server";
import { AppError } from "@/lib/api-response";

interface BucketEntry {
  timestamps: number[];
}

const buckets = new Map<string, BucketEntry>();

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") || "local";
}

export function checkRateLimit(
  key: string,
  limit = 60,
  windowMs = 60_000
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  const windowStart = now - windowMs;
  const existing = buckets.get(key) ?? { timestamps: [] };
  existing.timestamps = existing.timestamps.filter((ts) => ts > windowStart);

  if (existing.timestamps.length >= limit) {
    const oldest = existing.timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, existing);
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  existing.timestamps.push(now);
  buckets.set(key, existing);

  // Opportunistic cleanup so memory stays bounded in long-lived Node processes
  if (buckets.size > 5000) {
    for (const [k, v] of buckets.entries()) {
      const fresh = v.timestamps.filter((ts) => ts > windowStart);
      if (fresh.length === 0) buckets.delete(k);
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.timestamps.length),
    retryAfterSec: 0,
  };
}

export function enforceRateLimit(
  req: NextRequest,
  namespace: string,
  limit = 60,
  windowMs = 60_000,
  extraKey = ""
): void {
  const ip = getClientIp(req);
  const key = `${namespace}:${ip}:${extraKey}`;
  const result = checkRateLimit(key, limit, windowMs);
  if (!result.allowed) {
    throw new AppError(
      `Too many requests. Please wait ${result.retryAfterSec} seconds and try again.`,
      429,
      "RATE_LIMITED"
    );
  }
}
