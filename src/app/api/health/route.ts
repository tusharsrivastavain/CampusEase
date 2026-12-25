import { db } from "@/lib/db";
import { jsonOk } from "@/lib/api-response";
import { isEmailConfigured, isGoogleMapsConfigured, isSupabaseConfigured } from "@/lib/env";

export async function GET() {
  let dbStatus = "ok";
  try {
    await db.$queryRaw`SELECT 1`;
  } catch {
    dbStatus = "unreachable";
  }

  return jsonOk(
    {
      status: dbStatus === "ok" ? "healthy" : "degraded",
      database: dbStatus,
      integrations: {
        authProvider: process.env.AUTH_PROVIDER || "local",
        storageProvider: process.env.STORAGE_PROVIDER || "local",
        supabaseConfigured: isSupabaseConfigured(),
        emailConfigured: isEmailConfigured(),
        googleMapsConfigured: isGoogleMapsConfigured(),
      },
      timestamp: new Date().toISOString(),
    },
    dbStatus === "ok" ? 200 : 503
  );
}
