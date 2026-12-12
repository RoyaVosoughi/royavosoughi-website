import { NextResponse } from "next/server";

import { ADMIN_SESSION_COOKIE, getCurrentAdmin, revokeSessions } from "@/lib/admin/auth";

/** Logging out ends the session on the server too, so a copied cookie stops working. */
export async function POST() {
  let revoked = true;
  try {
    const admin = await getCurrentAdmin();
    if (admin) await revokeSessions(admin.id);
  } catch (err) {
    console.error("[admin/logout] revoke failed:", err);
    revoked = false;
  }

  const response = NextResponse.json({ ok: revoked }, { status: revoked ? 200 : 500 });
  response.cookies.delete({ name: ADMIN_SESSION_COOKIE, path: "/" });
  return response;
}
