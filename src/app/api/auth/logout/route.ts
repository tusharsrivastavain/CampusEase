import { destroySession } from "@/lib/auth/session";
import { jsonError, jsonOk } from "@/lib/api-response";

export async function POST() {
  try {
    await destroySession();
    return jsonOk({ signedOut: true });
  } catch (err) {
    return jsonError(err);
  }
}
