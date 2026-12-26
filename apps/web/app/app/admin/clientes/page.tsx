"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AppScrollPage } from "@/components/app/AppScrollPage";
import type { ClientFilter } from "@/lib/admin/client-segments";

type ApiClient = {
  id: string;
  email: string;
  fullName: string;
  createdAt: string;
  emailConfirmed: boolean;
  lastSignInAt: string | null;
  subscription: {
    plan: string;
    status: string;
    provider: string | null;
    cancel_at_period_end: boolean;
    current_period_end: string | null;
  };
  activity: { scanCount: number; savedCount: number; lastScanAt: string | null };
  flags: {
    paidStripe: boolean;
    complimentaryPlus: boolean;
    active: boolean;
    inactive: boolean;
    churned: boolean;
    freePlanUsed: boolean;
  };
};

type Summary = {
  totalRegistered: number;
  active: number;
  inactive: number;
  paidStripe: number;
  notPaidStripe: number;
  churned: number;
  freePlanUsed: number;
  complimentaryPlus: number;
  staffExcluded: number;
};

const FILTER_OPTIONS: { id: ClientFilter; label: string }[] = [
  { id: "all", label: "Todos" },
  { id: "active", label: "Activos" },
  { id: "inactive", label: "Inactivos" },
  { id: "paid", label: "Con suscripción de pago" },
  { id: "not_paid", label: "Sin suscripción de pago" },
  { id: "churned", label: "Dejaron / baja" },
  { id: "free_used", label: "Plan gratuito en uso" },
];

function fmtDate(iso: string | null) {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("es-ES", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function planLabel(c: ApiClient) {
  if (c.flags.paidStripe) {
    return `${c.subscription.plan} (Stripe)`;
  }
  if (c.flags.complimentaryPlus) return "Plus cortesía";
  if (c.subscription.provider === "admin") return "Plus admin";
  return "Gratis";
}

function StatCard({
  title,
  value,
  hint,
  active,
  onClick,
}: {
  title: string;
  value: number;
  hint?: string;
  active?: boolean;
  onClick?: () => void;
}) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`rounded-xl border p-4 text-left transition ${
        active ? "border-lime/60 bg-lime/10" : "border-line bg-deep hover:border-line/80"
      } ${onClick ? "cursor-pointer" : ""}`}
    >
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">{title}</p>
      <p className="mt-1 text-3xl font-bold tabular-nums text-ink">{value}</p>
      {hint ? <p className="mt-1 text-xs text-ink-muted">{hint}</p> : null}
    </Tag>
  );
}

export default function AdminClientsPage() {
  const [filter, setFilter] = useState<ClientFilter>("all");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [clients, setClients] = useState<ApiClient[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);

  const load = useCallback(async (f: ClientFilter) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/clients?filter=${encodeURIComponent(f)}`);
      const body = (await res.json()) as {
        error?: string;
        summary?: Summary;
        clients?: ApiClient[];
        generatedAt?: string;
      };
      if (!res.ok) {
        setError(body.error ?? "Sin acceso");
        return;
      }
      setSummary(body.summary ?? null);
      setClients(body.clients ?? []);
      setGeneratedAt(body.generatedAt ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error de red");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(filter);
  }, [filter, load]);

  const q = search.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      clients.filter((c) => {
        if (!q) return true;
        return (
          c.email.includes(q) ||
          c.fullName.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q)
        );
      }),
    [clients, q]
  );

  return (
    <AppScrollPage>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/app/admin" className="text-xs text-lime underline">
            ← Administración
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-ink">Clientes</h1>
          <p className="mt-2 text-sm text-ink-muted">
            Registros en Auth, actividad (últimos 30 días = activo) y suscripciones Stripe.
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          className="btn btn-ghost text-xs"
          onClick={() => void load(filter)}
        >
          {loading ? "Actualizando…" : "Actualizar"}
        </button>
      </div>

      {error ? (
        <p className="mt-6 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-ink">
          {error === "Forbidden" || error === "Unauthorized"
            ? "Inicia sesión con admin.radarinversion@gmail.com para ver este panel."
            : error}
        </p>
      ) : null}

      {summary ? (
        <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Registrados"
            value={summary.totalRegistered}
            hint={summary.staffExcluded ? `${summary.staffExcluded} cuenta(s) admin excluidas` : undefined}
            active={filter === "all"}
            onClick={() => setFilter("all")}
          />
          <StatCard
            title="Activos"
            value={summary.active}
            hint="Inicio de sesión ≤ 30 días"
            active={filter === "active"}
            onClick={() => setFilter("active")}
          />
          <StatCard
            title="Inactivos"
            value={summary.inactive}
            active={filter === "inactive"}
            onClick={() => setFilter("inactive")}
          />
          <StatCard
            title="Suscripción de pago"
            value={summary.paidStripe}
            active={filter === "paid"}
            onClick={() => setFilter("paid")}
          />
          <StatCard
            title="Sin pago"
            value={summary.notPaidStripe}
            active={filter === "not_paid"}
            onClick={() => setFilter("not_paid")}
          />
          <StatCard
            title="Dejaron / baja"
            value={summary.churned}
            hint="Tuvieron Stripe y ya no pagan"
            active={filter === "churned"}
            onClick={() => setFilter("churned")}
          />
          <StatCard
            title="Gratuito en uso"
            value={summary.freePlanUsed}
            hint="Entrada, scan o guardados"
            active={filter === "free_used"}
            onClick={() => setFilter("free_used")}
          />
          <StatCard title="Plus cortesía" value={summary.complimentaryPlus} />
        </section>
      ) : null}

      <section className="mt-8 flex flex-wrap items-end gap-4">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-ink-muted">Vista</span>
          <select
            className="rounded-lg border border-line bg-deep px-3 py-2 text-ink"
            value={filter}
            onChange={(e) => setFilter(e.target.value as ClientFilter)}
          >
            {FILTER_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-[200px] flex-1 flex-col gap-1 text-sm">
          <span className="text-ink-muted">Buscar</span>
          <input
            type="search"
            placeholder="Correo o nombre…"
            className="rounded-lg border border-line bg-deep px-3 py-2 text-ink"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        {generatedAt ? (
          <p className="text-xs text-ink-muted">Datos de {fmtDate(generatedAt)}</p>
        ) : null}
      </section>

      <div className="mt-6 overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[880px] text-left text-sm">
          <thead className="border-b border-line bg-deep text-xs uppercase tracking-wide text-ink-muted">
            <tr>
              <th className="px-3 py-2.5 font-semibold">Cliente</th>
              <th className="px-3 py-2.5 font-semibold">Plan</th>
              <th className="px-3 py-2.5 font-semibold">Estado</th>
              <th className="px-3 py-2.5 font-semibold">Último acceso</th>
              <th className="px-3 py-2.5 font-semibold">Registro</th>
              <th className="px-3 py-2.5 font-semibold">Uso</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {loading && filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-ink-muted">
                  Cargando…
                </td>
              </tr>
            ) : null}
            {!loading && filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-ink-muted">
                  No hay clientes en esta vista.
                </td>
              </tr>
            ) : null}
            {filtered.map((c) => (
              <tr key={c.id} className="bg-void/40 hover:bg-raised/40">
                <td className="px-3 py-2.5">
                  <p className="font-medium text-ink">{c.email || "—"}</p>
                  {c.fullName ? <p className="text-xs text-ink-muted">{c.fullName}</p> : null}
                  {!c.emailConfirmed ? (
                    <p className="text-xs text-amber-600">Correo sin confirmar</p>
                  ) : null}
                </td>
                <td className="px-3 py-2.5 text-ink">{planLabel(c)}</td>
                <td className="px-3 py-2.5">
                  <div className="flex flex-wrap gap-1">
                    {c.flags.active ? (
                      <span className="rounded bg-lime/15 px-1.5 py-0.5 text-[10px] font-semibold text-lime">
                        Activo
                      </span>
                    ) : c.flags.inactive ? (
                      <span className="rounded bg-ink-muted/15 px-1.5 py-0.5 text-[10px] text-ink-muted">
                        Inactivo
                      </span>
                    ) : null}
                    {c.flags.churned ? (
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-700">
                        Baja
                      </span>
                    ) : null}
                    {c.flags.freePlanUsed ? (
                      <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] text-sky-800">
                        Gratis usado
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    {c.subscription.status}
                    {c.subscription.cancel_at_period_end ? " · cancelación programada" : ""}
                  </p>
                </td>
                <td className="px-3 py-2.5 text-ink-muted">{fmtDate(c.lastSignInAt)}</td>
                <td className="px-3 py-2.5 text-ink-muted">{fmtDate(c.createdAt)}</td>
                <td className="px-3 py-2.5 text-xs text-ink-muted">
                  {c.activity.scanCount} scans · {c.activity.savedCount} guardados
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppScrollPage>
  );
}