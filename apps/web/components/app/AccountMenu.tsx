"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useSession } from "@/lib/ui/use-session";

export function AccountMenu() {
  const { loading, email, isAdmin } = useSession();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    await createClient().auth.signOut();
    router.replace("/");
    router.refresh();
  }

  if (loading) return null;
  if (!email) {
    return (
      <Link href="/iniciar-sesion?next=/app/inicio" className="btn btn-ghost px-2.5 py-1.5 text-xs">
        Iniciar sesión
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-1.5">
      <Link href="/app/configuracion" className="btn btn-ghost hidden px-2.5 py-1.5 text-xs sm:inline-flex" title="Cuenta y plan">
        Cuenta
      </Link>
      {isAdmin ? (
        <span className="rounded-full border border-lime/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-lime">
          Admin
        </span>
      ) : null}
      <span className="hidden max-w-[10rem] truncate text-xs text-ink-muted md:inline" title={email}>
        {email}
      </span>
      <button type="button" onClick={signOut} disabled={busy} className="btn btn-ghost px-2.5 py-1.5 text-xs">
        {busy ? "Saliendo…" : "Cerrar sesión"}
      </button>
    </div>
  );
}
