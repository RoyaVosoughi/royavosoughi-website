import { NextResponse } from "next/server";
import { z } from "zod";

import { isAdminConfigured, setSessionCookie, verifyAdminCredentials } from "@/lib/admin/auth";
import { releaseLoginAttempt, reserveLoginAttempt } from "@/lib/admin/login-rate-limit";
import { getClientIp } from "@/lib/http";
import { isSupabaseServiceConfigured } from "@/lib/supabase-admin";

const LoginSchema = z.object({
  email: z.string().trim().min(1).max(200),
  password: z.string().min(1).max(500),
});

export async function POST(request: Request) {
  if (!isAdminConfigured() || !isSupabaseServiceConfigured()) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  const ip = getClientIp(request);

  const attempt = await reserveLoginAttempt(parsed.data.email, ip);
  if (!attempt.allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const admin = await verifyAdminCredentials(parsed.data.email, parsed.data.password);
  if (!admin) {
    return NextResponse.json({ error: "invalid_credentials" }, { status: 401 });
  }

  await releaseLoginAttempt(attempt);

  const response = NextResponse.json({ ok: true });
  setSessionCookie(response, admin.id);
  return response;
}
