import type { ReactNode } from "react";

import { AdminFrame } from "@/components/admin/AdminFrame";
import { requireAdminPage } from "@/lib/admin/page-auth";

export default async function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  await requireAdminPage();

  return <AdminFrame>{children}</AdminFrame>;
}
