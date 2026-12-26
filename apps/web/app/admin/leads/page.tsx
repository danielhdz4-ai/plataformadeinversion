"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminScrollPage } from "@/components/admin/AdminScrollPage";
import Link from "next/link";

const OWNER_STATUSES = [
  "nuevo",
  "contactado",
  "valoracion",
  "presentado",
  "negociacion",
  "cerrado",
  "descartado",
] as const;

const INVESTOR_STATUSES = ["nuevo", "contactado", "calificado", "activo", "pausado", "descartado"] as const;

type OwnerLead = {
  id: string;
  asset_type: string;
  municipality: string;
  status: string;
  name: string;
  email: string;
  consent_teaser: boolean;
  admin_notes: string | null;
  next_contact_at: string | null;
  created_at: string;
};

type InvestorLead = {
  id: string;
  zone: string;
  status: string;
  name: string;
  email: string;
  asset_types: string[];
  admin_notes: string | null;
  created_at: string;
};

type LeadFilter = "all" | "nuevo" | "activos";

async function patchLead(body: {
  kind: "owner" | "investor";
  id: string;
  status?: string;
  admin_notes?: string;
  next_contact_at?: string | null;
}) {
  const res = await fetch("/api/admin/leads", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json()) as { error?: string };
  if (!res.ok) throw new Error(json.error ?? "Error al guardar");
}

function matchesFilter(status: string, filter: LeadFilter): boolean {
  if (filter === "all") return true;
  if (filter === "nuevo") return status === "nuevo";
  return !["cerrado", "descartado", "pausado"].includes(status);
}

function LeadNotesRow({
  kind,
  id,
  initial,
  onSaved,
}: {
  kind: "owner" | "investor";
  id: string;
  initial: string;
  onSaved: () => void;
}) {
  const [notes, setNotes] = useState(initial);
  const [saving, setSaving] = useState(false);
  useEffect(() => setNotes(initial), [initial, id]);

  return (
    <div className="mt-1 flex flex-col gap-1">
      <textarea
        className="min-h-[52px] w-full max-w-md rounded-lg border border-line bg-deep px-2 py-1 text-xs text-ink"
        placeholder="Notas internas…"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />
      <button
        type="button"
        disabled={saving || notes === initial}
        className="w-fit text-xs text-lime underline disabled:opacity-40"
        onClick={() => {
          setSaving(true);
          void patchLead({ kind, id, admin_notes: notes })
            .then(onSaved)
            .catch((e: Error) => alert(e.message))
            .finally(() => setSaving(false));
        }}
      >
        {saving ? "Guardando…" : "Guardar notas"}
      </button>
    </div>
  );
}

export default function AdminLeadsPage() {
  const [owners, setOwners] = useState<OwnerLead[]>([]);
  const [investors, setInvestors] = useState<InvestorLead[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [teaserUrl, setTeaserUrl] = useState<string | null>(null);
  const [filter, setFilter] = useState<LeadFilter>("all");
  const [search, setSearch] = useState("");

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

  const q = search.trim().toLowerCase();

  const filteredOwners = useMemo(
    () =>
      owners.filter((o) => {
        if (!matchesFilter(o.status, filter)) return false;
        if (!q) return true;
        return (
          o.email.toLowerCase().includes(q) ||
          o.name.toLowerCase().includes(q) ||
          o.municipality.toLowerCase().includes(q) ||
          o.asset_type.toLowerCase().includes(q)
        );
      }),
    [owners, filter, q]
  );

  const filteredInvestors = useMemo(
    () =>
      investors.filter((i) => {
        if (!matchesFilter(i.status, filter)) return false;
        if (!q) return true;
        return (
          i.email.toLowerCase().includes(q) ||
          i.name.toLowerCase().includes(q) ||
          (i.zone ?? "").toLowerCase().includes(q)
        );
      }),
    [investors, filter, q]
  );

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

  async function updateStatus(kind: "owner" | "investor", id: string, status: string) {
    try {
      await patchLead({ kind, id, status });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    }
  }

  async function updateNextContact(id: string, value: string) {
    try {
      await patchLead({
        kind: "owner",
        id,
        next_contact_at: value ? new Date(value).toISOString() : null,
      });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    }
  }

  return (
    <AdminScrollPage>
      <Link href="/admin" className="text-xs text-lime underline">
        ← Resumen
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-ink">Leads — captación</h1>
      <p className="mt-2 text-sm text-ink-muted">Solo administración. Presentación manual a inversores.</p>

      <div className="mt-6 flex flex-wrap items-end gap-4">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-ink-muted">Filtro</span>
          <select
            className="rounded-lg border border-line bg-deep px-3 py-2 text-ink"
            value={filter}
            onChange={(e) => setFilter(e.target.value as LeadFilter)}
          >
            <option value="all">Todos</option>
            <option value="nuevo">Solo nuevos</option>
            <option value="activos">En pipeline (no cerrados)</option>
          </select>
        </label>
        <label className="flex min-w-[200px] flex-1 flex-col gap-1 text-sm">
          <span className="text-ink-muted">Buscar</span>
          <input
            type="search"
            className="rounded-lg border border-line bg-deep px-3 py-2 text-ink"
            placeholder="Email, nombre, municipio…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <p className="text-sm text-ink-muted">
          {filteredOwners.length} propietarios · {filteredInvestors.length} inversores
        </p>
      </div>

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
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-ink-muted">
              <th className="py-2 pr-4">Fecha</th>
              <th className="py-2 pr-4">Activo</th>
              <th className="py-2 pr-4">Zona</th>
              <th className="py-2 pr-4">Contacto</th>
              <th className="py-2 pr-4">Estado</th>
              <th className="py-2 pr-4">Próximo contacto</th>
              <th className="py-2 pr-4">Notas</th>
              <th className="py-2">Ficha</th>
            </tr>
          </thead>
          <tbody>
            {filteredOwners.map((o) => (
              <tr key={o.id} className="border-b border-line/60 align-top">
                <td className="py-2 pr-4 text-ink-muted">{new Date(o.created_at).toLocaleDateString("es-ES")}</td>
                <td className="py-2 pr-4">{o.asset_type}</td>
                <td className="py-2 pr-4">{o.municipality}</td>
                <td className="py-2 pr-4">
                  {o.name}
                  <br />
                  <span className="text-ink-muted">{o.email}</span>
                </td>
                <td className="py-2 pr-4">
                  <select
                    className="rounded border border-line bg-deep px-2 py-1 text-ink"
                    value={o.status}
                    onChange={(e) => void updateStatus("owner", o.id, e.target.value)}
                  >
                    {OWNER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="py-2 pr-4">
                  <input
                    type="datetime-local"
                    className="rounded border border-line bg-deep px-2 py-1 text-xs"
                    value={
                      o.next_contact_at
                        ? new Date(o.next_contact_at).toISOString().slice(0, 16)
                        : ""
                    }
                    onChange={(e) => void updateNextContact(o.id, e.target.value)}
                  />
                </td>
                <td className="py-2 pr-4">
                  <LeadNotesRow
                    kind="owner"
                    id={o.id}
                    initial={o.admin_notes ?? ""}
                    onSaved={() => void load()}
                  />
                </td>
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
            {filteredOwners.length === 0 && (
              <tr>
                <td colSpan={8} className="py-6 text-center text-ink-muted">
                  Sin leads con este filtro.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <h2 className="mt-12 text-lg font-semibold">Inversores</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-ink-muted">
              <th className="py-2 pr-4">Fecha</th>
              <th className="py-2 pr-4">Zona</th>
              <th className="py-2 pr-4">Activos</th>
              <th className="py-2 pr-4">Contacto</th>
              <th className="py-2 pr-4">Estado</th>
              <th className="py-2">Notas</th>
            </tr>
          </thead>
          <tbody>
            {filteredInvestors.map((i) => (
              <tr key={i.id} className="border-b border-line/60 align-top">
                <td className="py-2 pr-4 text-ink-muted">{new Date(i.created_at).toLocaleDateString("es-ES")}</td>
                <td className="py-2 pr-4">{i.zone}</td>
                <td className="py-2 pr-4">{i.asset_types?.join(", ")}</td>
                <td className="py-2 pr-4">
                  {i.name}
                  <br />
                  <span className="text-ink-muted">{i.email}</span>
                </td>
                <td className="py-2 pr-4">
                  <select
                    className="rounded border border-line bg-deep px-2 py-1 text-ink"
                    value={i.status}
                    onChange={(e) => void updateStatus("investor", i.id, e.target.value)}
                  >
                    {INVESTOR_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="py-2 pr-4">
                  <LeadNotesRow
                    kind="investor"
                    id={i.id}
                    initial={i.admin_notes ?? ""}
                    onSaved={() => void load()}
                  />
                </td>
              </tr>
            ))}
            {filteredInvestors.length === 0 && (
              <tr>
                <td colSpan={6} className="py-6 text-center text-ink-muted">
                  Sin inversores con este filtro.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminScrollPage>
  );
}