import { NextRequest } from "next/server";
import { destroySession } from "@/lib/auth/session";
import { jsonError, jsonOk } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  try {
    await destroySession(req);
    return jsonOk({ signedOut: true });
  } catch (err) {
    return jsonError(err);
  }
}
