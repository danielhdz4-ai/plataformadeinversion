"use client";

import Link from "next/link";
import { useState } from "react";
import type { AssetTypeId } from "@/content/vender";
import { ASSET_TYPES } from "@/content/vender";
import { leadFormUi } from "./lead-form-ui";

export function InvestorLeadForm({ sourcePage }: { sourcePage: string }) {
  const [assetTypes, setAssetTypes] = useState<AssetTypeId[]>([]);
  const [zone, setZone] = useState("");
  const [ticketMin, setTicketMin] = useState("");
  const [ticketMax, setTicketMax] = useState("");
  const [yieldTarget, setYieldTarget] = useState("");
  const [profileType, setProfileType] = useState<"particular" | "empresa" | "">("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleAsset(id: AssetTypeId) {
    setAssetTypes((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (assetTypes.length === 0) {
      setError("Selecciona al menos un tipo de activo.");
      return;
    }
    if (!consent) {
      setError("Debes aceptar la política de privacidad.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/leads/investor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assetTypes,
          zone,
          ticketMin: ticketMin ? Number(ticketMin) : undefined,
          ticketMax: ticketMax ? Number(ticketMax) : undefined,
          yieldTarget: yieldTarget || undefined,
          profileType: profileType || undefined,
          name,
          email,
          phone: phone || undefined,
          consentPrivacy: true,
          sourcePage,
          website,
        }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(body.error ?? "No se pudo enviar.");
        return;
      }
      setDone(true);
    } catch {
      setError("Error de red.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className={`${leadFormUi.card} text-center text-sm ${leadFormUi.muted}`}>
        Hemos registrado tu interés. Te hemos enviado un correo de confirmación a{" "}
        <strong className="text-[var(--ds-fg)]">{email}</strong>.
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className={leadFormUi.card}>
      <p className={`text-[11px] uppercase tracking-widest ${leadFormUi.muted}`}>
        Sin cifras de red ni promesas de operaciones. Tratamiento conforme al RGPD.
      </p>
      <fieldset className="mt-6">
        <legend className="text-sm font-medium text-[var(--ds-fg)]">Tipos de activo que te interesan</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {ASSET_TYPES.map((a) => (
            <label key={a.id} className="cursor-pointer">
              <input type="checkbox" className="sr-only" checked={assetTypes.includes(a.id)} onChange={() => toggleAsset(a.id)} />
              <span
                className={`inline-block rounded-full border px-3 py-1 text-xs ${
                  assetTypes.includes(a.id)
                    ? "border-[var(--ds-accent-line)] bg-[var(--color-lime-300)]/25 text-[var(--ds-fg)]"
                    : `border-[var(--ds-line)] ${leadFormUi.muted}`
                }`}
              >
                {a.id.replace(/-/g, " ")}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-6 space-y-5">
        <label className={leadFormUi.label}>
          Zona de inversión
          <input className={leadFormUi.control} value={zone} onChange={(e) => setZone(e.target.value)} required />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={leadFormUi.label}>
            Ticket mínimo (€)
            <input className={leadFormUi.control} inputMode="numeric" value={ticketMin} onChange={(e) => setTicketMin(e.target.value)} />
          </label>
          <label className={leadFormUi.label}>
            Ticket máximo (€)
            <input className={leadFormUi.control} inputMode="numeric" value={ticketMax} onChange={(e) => setTicketMax(e.target.value)} />
          </label>
        </div>
        <label className={leadFormUi.label}>
          Rentabilidad objetivo (opcional)
          <input className={leadFormUi.control} value={yieldTarget} onChange={(e) => setYieldTarget(e.target.value)} />
        </label>
        <label className={leadFormUi.label}>
          Perfil
          <select className={leadFormUi.control} value={profileType} onChange={(e) => setProfileType(e.target.value as typeof profileType)}>
            <option value="">Selecciona…</option>
            <option value="particular">Particular patrimonial</option>
            <option value="empresa">Empresa / sociedad</option>
          </select>
        </label>
        <label className={leadFormUi.label}>
          Nombre
          <input className={leadFormUi.control} required value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className={leadFormUi.label}>
          Correo
          <input type="email" className={leadFormUi.control} required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className={leadFormUi.label}>
          Teléfono (opcional)
          <input className={leadFormUi.control} value={phone} onChange={(e) => setPhone(e.target.value)} />
        </label>
        <label className={`flex gap-3 ${leadFormUi.label}`}>
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>
            Acepto la{" "}
            <Link href="/legal/privacidad" className="underline">
              política de privacidad
            </Link>
            .
          </span>
        </label>
      </div>
      <input type="text" name="website" className="absolute left-[-9999px] opacity-0" tabIndex={-1} value={website} onChange={(e) => setWebsite(e.target.value)} aria-hidden />
      {error && (
        <p className="mt-4 text-sm text-[var(--ds-negative)]" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-primary mt-8 w-full sm:w-auto" disabled={busy}>
        {busy ? "Enviando…" : "Enviar interés"}
      </button>
    </form>
  );
}