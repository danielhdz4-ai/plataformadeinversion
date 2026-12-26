"use client";

import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { UserAvatar } from "@/components/app/UserAvatar";
import { adminSectionTitle } from "@/lib/admin/admin-nav";
import { createClient } from "@/lib/supabase/client";
import { useSession } from "@/lib/ui/use-session";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { email, profile } = useSession();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.documentElement.classList.add("app-boutique");
    return () => document.documentElement.classList.remove("app-boutique");
  }, []);

  async function signOut() {
    setBusy(true);
    await createClient().auth.signOut();
    router.replace("/iniciar-sesion?next=/admin");
    router.refresh();
  }

  return (
    <div className="app-shell app-boutique flex h-screen overflow-hidden bg-void text-ink">
      <AdminSidebar />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="app-header-bar flex shrink-0 items-center justify-between gap-4 border-b border-line bg-void px-4 py-2.5 md:px-6">
          <div className="flex items-center gap-2 text-[12px] font-semibold">
            <span className="eyebrow">Radar</span>
            <span className="text-line">/</span>
            <span className="text-lime">Admin</span>
            <span className="text-line">/</span>
            <span className="text-ink-muted">{adminSectionTitle(pathname)}</span>
          </div>
          <div className="flex items-center gap-3">
            {email ? (
              <>
                <UserAvatar
                  name={profile?.fullName}
                  email={email}
                  url={profile?.avatarUrl}
                  size={28}
                />
                <span className="hidden max-w-[12rem] truncate text-xs text-ink md:inline">{email}</span>
              </>
            ) : null}
            <button
              type="button"
              disabled={busy}
              onClick={() => void signOut()}
              className="btn btn-ghost px-3 py-1.5 text-xs"
            >
              {busy ? "…" : "Cerrar sesión"}
            </button>
          </div>
        </header>
        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">{children}</main>
      </div>
    </div>
  );
}