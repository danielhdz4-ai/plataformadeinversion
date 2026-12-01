"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";

const KEY = "ri-cookie-consent";

export type CookieConsent = "accepted" | "rejected";

export function readConsent(): CookieConsent | null {
  try {
    const v = window.localStorage.getItem(KEY);
    return v === "accepted" || v === "rejected" ? v : null;
  } catch {
    return null;
  }
}

/**
 * Banner de cookies con rechazo equivalente a aceptar. El sitio no carga
 * analítica ni cookies no técnicas hasta que haya consentimiento.
 */
export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(readConsent() === null);
    const reopen = () => setVisible(true);
    window.addEventListener("ri:open-cookie-settings", reopen);
    return () => window.removeEventListener("ri:open-cookie-settings", reopen);
  }, []);

  function choose(value: CookieConsent) {
    try {
      window.localStorage.setItem(KEY, value);
    } catch {
      /* almacenamiento no disponible */
    }
    window.dispatchEvent(new CustomEvent("ri:cookie-consent", { detail: value }));
    setVisible(false);
  }

  if (!visible) return null;
  return (
    <div
      role="region"
      aria-label="Preferencias de cookies"
      className="ds ds-dark fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-3xl animate-modal-in rounded-tile border border-white/12 !bg-ink-900 p-5 shadow-lift sm:inset-x-6 sm:bottom-6"
    >
      <p className="text-sm leading-relaxed text-white/85">
        Usamos cookies técnicas necesarias para que el sitio funcione. No activamos analítica ni cookies de terceros
        hasta que lo autorices. Más información en la{" "}
        <Link href="/legal/cookies" className="underline underline-offset-4">
          política de cookies
        </Link>
        .
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button variant="secondary" arrow={false} size="sm" onClick={() => choose("rejected")}>
          Rechazar
        </Button>
        <Button variant="secondary" arrow={false} size="sm" onClick={() => choose("accepted")}>
          Aceptar
        </Button>
      </div>
    </div>
  );
}
