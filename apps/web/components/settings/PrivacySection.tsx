"use client";

import Link from "next/link";
import { useState } from "react";
import { Frame, NoticeBar, type Notice } from "@/components/settings/ui";
import { LEGAL } from "@/lib/legal-config";
import type { Prefs, Profile } from "@/lib/profile";
import type { User } from "@supabase/supabase-js";

export function PrivacySection({ user, profile, prefs }: { user: User; profile: Profile; prefs: Prefs }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  async function exportData() {
    setBusy(true);
    setNotice(null);
    try {
      let saved: unknown = [];
      try {
        const res = await fetch("/api/saved");
        if (res.ok) saved = ((await res.json()) as { items?: unknown }).items ?? [];
      } catch {
        /* sin guardados */
      }
      const payload = {
        exportadoEl: new Date().toISOString(),
        cuenta: { id: user.id, email: user.email, creadaEl: user.created_at },
        perfil: { ...profile, avatarUrl: profile.avatarUrl?.startsWith("data:") ? "(imagen incrustada)" : profile.avatarUrl },
        preferencias: prefs,
        guardados: saved,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "radar-inversion-mis-datos.json";
      a.click();
      URL.revokeObjectURL(a.href);
      setNotice({ tone: "ok", text: "Descarga iniciada." });
    } catch {
      setNotice({ tone: "error", text: "No se pudo generar la exportación." });
    } finally {
      setBusy(false);
    }
  }

  const deleteHref = `mailto:${LEGAL.email}?subject=${encodeURIComponent("Solicitud de eliminación de cuenta")}&body=${encodeURIComponent(
    `Solicito la eliminación de mi cuenta y de mis datos personales.\nCuenta: ${user.email ?? ""}`
  )}`;

  return (
    <div className="space-y-10">
      <Frame title="Descargar mis datos" description="Obtén una copia de tu perfil, preferencias e inmuebles guardados en formato JSON.">
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" onClick={exportData} disabled={busy} className="btn btn-secondary">
            {busy ? "Preparando…" : "Descargar copia"}
          </button>
          <NoticeBar notice={notice} />
        </div>
      </Frame>
      <Frame title="Privacidad y legal">
        <ul className="space-y-2 text-sm">
          <li>
            <Link href="/privacidad" className="text-ink underline underline-offset-4 hover:text-lime">
              Política de privacidad
            </Link>
          </li>
          <li>
            <Link href="/cookies" className="text-ink underline underline-offset-4 hover:text-lime">
              Política de cookies
            </Link>
          </li>
          <li>
            <Link href="/terminos" className="text-ink underline underline-offset-4 hover:text-lime">
              Términos de uso
            </Link>
          </li>
        </ul>
      </Frame>
      <Frame title="Eliminar cuenta" description="Borramos tu cuenta y tus datos personales. Esta acción no se puede deshacer.">
        <a href={deleteHref} className="btn btn-danger">
          Solicitar eliminación de cuenta
        </a>
        <p className="mt-3 text-[11px] text-ink-muted">Responderemos en un máximo de 30 días, como exige el RGPD.</p>
      </Frame>
    </div>
  );
}
