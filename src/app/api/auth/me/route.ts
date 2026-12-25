import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { jsonError, jsonOk } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    return jsonOk({ user });
  } catch (err) {
    return jsonError(err);
  }
}
