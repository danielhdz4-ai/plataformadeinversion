import { AdminShell } from "@/components/admin/AdminShell";
import { requireAdminUser } from "@/lib/admin/require-admin";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import "../app/immersive.css";

export const metadata: Metadata = {
  title: "Administración",
  robots: { index: false, follow: false },
};

export default async function AdminConsoleLayout({ children }: { children: ReactNode }) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    if (auth.status === 401) {
      redirect("/iniciar-sesion?next=/admin");
    }
    redirect("/app/inicio");
  }

  return <AdminShell>{children}</AdminShell>;
}