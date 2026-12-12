import "server-only";

import { redirect } from "next/navigation";

import { getCurrentAdmin, type CurrentAdmin } from "@/lib/admin/auth";

/**
 * Call first in every protected admin page, before any data read. The layout's
 * check is not enough: Next can render a page segment without running its
 * layouts (partial RSC requests), so each page has to guard itself.
 */
export async function requireAdminPage(): Promise<CurrentAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
