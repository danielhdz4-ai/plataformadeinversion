import { AdminShell } from "@/components/admin/AdminShell";
import { requireAdminUser } from "@/lib/admin/require-admin";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";

export default async function AdminProtectedLayout({ children }: { children: ReactNode }) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    if (auth.status === 401) {
      redirect("/iniciar-sesion?next=/admin");
    }
    redirect("/admin/sin-acceso");
  }

  return <AdminShell>{children}</AdminShell>;
}