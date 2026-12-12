import { NextResponse } from "next/server";
import { z } from "zod";

import { requireRole } from "@/lib/admin/auth";
import { writeAuditLog } from "@/lib/admin/queries";
import { site } from "@/lib/site";
import { registerTelegramWebhook } from "@/lib/telegram";

const BodySchema = z.object({ baseUrl: z.url() });

/**
 * Telegram sends every message, plus the webhook secret, to this address — so
 * it has to be one of this site's own, never whatever the caller asks for.
 */
function isOwnOrigin(baseUrl: string): boolean {
  const hosts = [process.env.VERCEL_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL];
  const allowed = [new URL(site.url).origin, ...hosts.filter(Boolean).map((host) => `https://${host}`)];
  return allowed.includes(new URL(baseUrl).origin);
}

export async function POST(request: Request) {
  const gate = await requireRole("editor");
  if (!gate.ok) {
    return NextResponse.json({ error: "unauthorized" }, { status: gate.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  if (!isOwnOrigin(parsed.data.baseUrl)) {
    return NextResponse.json({ error: "base_url_not_allowed" }, { status: 400 });
  }

  try {
    const result = await registerTelegramWebhook(parsed.data.baseUrl);
    await writeAuditLog("channel.telegram.register_webhook", parsed.data.baseUrl);
    return NextResponse.json(result);
  } catch (err) {
    console.error("[admin/channels/telegram/register-webhook] failed:", err);
    return NextResponse.json({ error: "webhook_registration_failed" }, { status: 500 });
  }
}
