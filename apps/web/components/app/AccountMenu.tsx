"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { UserAvatar } from "@/components/app/UserAvatar";
import { createClient } from "@/lib/supabase/client";
import { useEntitlements } from "@/lib/ui/use-entitlements";
import { useSession } from "@/lib/ui/use-session";

export function AccountMenu() {
  const { loading, email, isAdmin, profile } = useSession();
  const ent = useEntitlements();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function signOut() {
    setBusy(true);
    await createClient().auth.signOut();
    router.replace("/");
    router.refresh();
  }

  if (loading) return null;
  if (!email) {
    return (
      <Link href="/iniciar-sesion?next=/app/inicio" className="btn btn-ghost px-3 py-2 text-xs">
        Iniciar sesión
      </Link>
    );
  }
  const display = profile?.fullName || email;
  const item =
    "block w-full px-4 py-2.5 text-left text-[13px] text-ink hover:bg-raised focus-visible:bg-raised focus-visible:outline-none";
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2.5 rounded-full border border-line py-1 pl-1 pr-3 transition hover:border-ink/50"
      >
        <UserAvatar name={profile?.fullName} email={email} url={profile?.avatarUrl} size={28} />
        <span className="hidden max-w-[10rem] truncate text-xs text-ink md:inline">{display}</span>
        {isAdmin ? (
          <span className="rounded-sm border border-lime/40 px-1.5 py-px text-[9px] font-medium uppercase tracking-widest text-lime">
            Admin
          </span>
        ) : ent.isPaid ? (
          <span className="rounded-sm border border-lime/40 px-1.5 py-px text-[9px] font-medium uppercase tracking-widest text-lime">
            {ent.loading ? "…" : ent.planLabel || ent.planName}
          </span>
        ) : null}
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-[60] mt-2 w-64 overflow-hidden rounded-md border border-line bg-surface shadow-2xl"
        >
          <div className="border-b border-line px-4 py-3">
            <p className="truncate text-sm font-medium text-ink">{display}</p>
            <p className="truncate text-[11px] text-ink-muted">{email}</p>
          </div>
          <Link role="menuitem" href="/app/ajustes" className={item} onClick={() => setOpen(false)}>
            Mi perfil y ajustes
          </Link>
          <Link role="menuitem" href="/app/ajustes?tab=seguridad" className={item} onClick={() => setOpen(false)}>
            Contraseña y seguridad
          </Link>
          <Link role="menuitem" href="/app/premium" className={item} onClick={() => setOpen(false)}>
            Mi plan
          </Link>
          <Link role="menuitem" href="/app/configuracion" className={item} onClick={() => setOpen(false)}>
            Cuenta y facturación
          </Link>
          {isAdmin ? (
            <Link role="menuitem" href="/app/admin" className={item} onClick={() => setOpen(false)}>
              Panel de administración
            </Link>
          ) : null}
          <Link role="menuitem" href="/app/guardados" className={item} onClick={() => setOpen(false)}>
            Guardados
          </Link>
          <button
            role="menuitem"
            type="button"
            onClick={signOut}
            disabled={busy}
            className={`${item} border-t border-line text-ink-muted`}
          >
            {busy ? "Saliendo…" : "Cerrar sesión"}
          </button>
        </div>
      )}
    </div>
  );
}