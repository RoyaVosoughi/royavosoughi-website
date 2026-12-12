import "server-only";

import { getClientIp } from "@/lib/http";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";

/**
 * Small per-IP limiter for public endpoints that have no chat session
 * (feedback, proposal response, contract acceptance). Reuses the
 * rate_limit_hits table the chat and admin-login limiters already write to,
 * under its own key prefix. Fails open when Supabase or the IP is missing —
 * same stance as lib/ai/rate-limit.ts.
 *
 * Returns true when the request may proceed.
 */
export async function allowPublicRequest(
  request: Request,
  bucket: string,
  max: number,
  windowMinutes: number,
): Promise<boolean> {
  const ip = getClientIp(request);
  const supabase = getSupabaseAdminClient();
  if (!ip || !supabase) return true;

  const key = `public:${bucket}:${ip}`;
  const since = new Date(Date.now() - windowMinutes * 60_000).toISOString();

  const { count, error } = await supabase
    .from("rate_limit_hits")
    .select("id", { count: "exact", head: true })
    .eq("hit_key", key)
    .gte("created_at", since);
  if (error) {
    console.error("[public-rate-limit] count failed:", error.message);
    return true;
  }
  if ((count ?? 0) >= max) return false;

  const { error: insertError } = await supabase.from("rate_limit_hits").insert({ hit_key: key });
  if (insertError) console.error("[public-rate-limit] insert failed:", insertError.message);
  return true;
}
