import "server-only";

import { getSupabaseAdminClient } from "@/lib/supabase-admin";

/**
 * Brute-force guard for /api/admin/login — reuses the same rate_limit_hits
 * table the chat channels use (see lib/ai/rate-limit.ts), but keyed and
 * thresholded separately: only *failed* attempts stay counted (a
 * legitimate admin logging in repeatedly never locks themselves out), and
 * the window is tighter since this guards credential stuffing, not chat abuse.
 */
const WINDOW_MINUTES = 15;
const MAX_FAILED_ATTEMPTS = 5;

function emailKey(email: string): string {
  return `admin-login:email:${email.trim().toLowerCase()}`;
}

function ipKey(ip: string): string {
  return `admin-login:ip:${ip}`;
}

async function countHits(supabase: NonNullable<ReturnType<typeof getSupabaseAdminClient>>, key: string, since: string) {
  const { count, error } = await supabase
    .from("rate_limit_hits")
    .select("id", { count: "exact", head: true })
    .eq("hit_key", key)
    .gte("created_at", since);

  if (error) {
    console.error("[admin login] rate limit count failed:", error.message);
    return 0;
  }
  return count ?? 0;
}

export type LoginAttempt = { allowed: boolean; hitIds: number[] };

async function removeHits(supabase: NonNullable<ReturnType<typeof getSupabaseAdminClient>>, ids: number[]) {
  if (!ids.length) return;
  const { error } = await supabase.from("rate_limit_hits").delete().in("id", ids);
  if (error) console.error("[admin login] failed to remove attempt:", error.message);
}

/**
 * Records the attempt BEFORE the password is checked, then counts it. Counting
 * first and recording afterwards let parallel guesses all pass the check.
 * A failed login leaves its rows in place; releaseLoginAttempt removes them on
 * success. Fails open if Supabase isn't configured — the route's own
 * isSupabaseServiceConfigured() gate handles that case before this runs.
 */
export async function reserveLoginAttempt(email: string, ip: string | null): Promise<LoginAttempt> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return { allowed: true, hitIds: [] };

  const keys = [emailKey(email), ...(ip ? [ipKey(ip)] : [])];
  const { data, error } = await supabase
    .from("rate_limit_hits")
    .insert(keys.map((hit_key) => ({ hit_key })))
    .select("id");
  if (error) console.error("[admin login] failed to record attempt:", error.message);
  const hitIds = (data ?? []).map((row) => row.id as number);

  const since = new Date(Date.now() - WINDOW_MINUTES * 60_000).toISOString();
  for (const key of keys) {
    if ((await countHits(supabase, key, since)) > MAX_FAILED_ATTEMPTS) {
      // A refused attempt isn't a guess, so it must not extend the lockout.
      await removeHits(supabase, hitIds);
      return { allowed: false, hitIds: [] };
    }
  }
  return { allowed: true, hitIds };
}

export async function releaseLoginAttempt(attempt: LoginAttempt): Promise<void> {
  const supabase = getSupabaseAdminClient();
  if (supabase) await removeHits(supabase, attempt.hitIds);
}
