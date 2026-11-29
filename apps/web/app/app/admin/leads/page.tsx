"use client";

import { useCallback, useEffect, useState } from "react";
import { AppScrollPage } from "@/components/app/AppScrollPage";

type OwnerLead = {
  id: string;
  asset_type: string;
  municipality: string;
  status: string;
  name: string;
  email: string;
  consent_teaser: boolean;
  created_at: string;
};

type InvestorLead = {
  id: string;
  zone: string;
  status: string;
  name: string;
  email: string;
  asset_types: string[];
  created_at: string;
};

export default function AdminLeadsPage() {
  const [owners, setOwners] = useState<OwnerLead[]>([]);
  const [investors, setInvestors] = useState<InvestorLead[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [teaserUrl, setTeaserUrl] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const res = await fetch("/api/admin/leads");
    const body = (await res.json()) as { error?: string; owners?: OwnerLead[]; investors?: InvestorLead[] };
    if (!res.ok) {
      setError(body.error ?? "Sin acceso");
      return;
    }
    setOwners(body.owners ?? []);
    setInvestors(body.investors ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function createTeaser(id: string) {
    setTeaserUrl(null);
    const res = await fetch("/api/admin/leads/teaser", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ownerLeadId: id, ttlDays: 14 }),
    });
    const body = (await res.json()) as { url?: string; error?: string };
    if (!res.ok) {
      setError(body.error ?? "No se pudo crear enlace");
      return;
    }
    if (body.url) {
      setTeaserUrl(body.url);
      void navigator.clipboard?.writeText(body.url);
    }
  }

  return (
    <AppScrollPage>
      <h1 className="text-2xl font-bold text-ink">Leads — captación</h1>
      <p className="mt-2 text-sm text-ink-muted">Solo administración. Presentación manual a inversores.</p>
      {error && (
        <p className="mt-4 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
      {teaserUrl && (
        <p className="mt-4 rounded-lg border border-lime/30 bg-lime/5 p-3 text-sm">
          Enlace copiado: <code className="break-all">{teaserUrl}</code>
        </p>
      )}
      <h2 className="mt-10 text-lg font-semibold">Propietarios</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-ink-muted">
              <th className="py-2 pr-4">Fecha</th>
              <th className="py-2 pr-4">Activo</th>
              <th className="py-2 pr-4">Zona</th>
              <th className="py-2 pr-4">Contacto</th>
              <th className="py-2 pr-4">Estado</th>
              <th className="py-2">Ficha</th>
            </tr>
          </thead>
          <tbody>
            {owners.map((o) => (
              <tr key={o.id} className="border-b border-line/60">
                <td className="py-2 pr-4 text-ink-muted">{new Date(o.created_at).toLocaleDateString("es-ES")}</td>
                <td className="py-2 pr-4">{o.asset_type}</td>
                <td className="py-2 pr-4">{o.municipality}</td>
                <td className="py-2 pr-4">
                  {o.name}
                  <br />
                  <span className="text-ink-muted">{o.email}</span>
                </td>
                <td className="py-2 pr-4">{o.status}</td>
                <td className="py-2">
                  {o.consent_teaser ? (
                    <button type="button" className="text-lime underline" onClick={() => void createTeaser(o.id)}>
                      Copiar enlace seguro
                    </button>
                  ) : (
                    <span className="text-ink-muted">Sin consentimiento</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2 className="mt-12 text-lg font-semibold">Inversores</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-ink-muted">
              <th className="py-2 pr-4">Fecha</th>
              <th className="py-2 pr-4">Zona</th>
              <th className="py-2 pr-4">Activos</th>
              <th className="py-2 pr-4">Contacto</th>
              <th className="py-2 pr-4">Estado</th>
            </tr>
          </thead>
          <tbody>
            {investors.map((i) => (
              <tr key={i.id} className="border-b border-line/60">
                <td className="py-2 pr-4 text-ink-muted">{new Date(i.created_at).toLocaleDateString("es-ES")}</td>
                <td className="py-2 pr-4">{i.zone}</td>
                <td className="py-2 pr-4">{i.asset_types?.join(", ")}</td>
                <td className="py-2 pr-4">
                  {i.name}
                  <br />
                  <span className="text-ink-muted">{i.email}</span>
                </td>
                <td className="py-2 pr-4">{i.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppScrollPage>
  );
}
