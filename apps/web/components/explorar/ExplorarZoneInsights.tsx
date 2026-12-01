"use client";

import Link from "next/link";
import type { ExplorarZoneInsights } from "@/lib/explorar/zone-insights";

type Props = {
  insights: ExplorarZoneInsights;
  activeCp: string | null;
  oportunidadesHref?: string | null;
  zoneLabel?: string | null;
};

function fmtEuro(n: number | null) {
  if (n == null) return "—";
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(n);
}

function fmtSqm(n: number | null) {
  if (n == null) return "—";
  return `${Math.round(n).toLocaleString("es-ES")} €/m²`;
}

export function ExplorarZoneInsights({ insights, activeCp, oportunidadesHref, zoneLabel }: Props) {
  if (insights.total === 0) return null;

  return (
    <section
      className="mx-4 mt-4 grid gap-3 lg:mx-8 lg:grid-cols-[1fr_minmax(0,1.2fr)]"
      aria-label="Resumen del mercado en la zona"
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-1">
        <InsightCard label="Ventas activas" value={insights.total.toLocaleString("es-ES")} accent="mint" />
        <InsightCard label="Precio mediano" value={fmtEuro(insights.medianPrice)} />
        <InsightCard label="€/m² mediano" value={fmtSqm(insights.medianPriceSqm)} />
        <InsightCard
          label="Con ROI estimado"
          value={insights.withRoi.toLocaleString("es-ES")}
          hint={`${insights.flaggedOpportunity} marcadas oportunidad`}
        />
      </div>

      <div className="rounded-2xl border border-line bg-surface/80 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="eyebrow text-ink-muted">Mix de portales</p>
            <p className="text-sm font-semibold text-ink">
              {activeCp ? `CP ${activeCp}` : zoneLabel ? zoneLabel : "Zona del mapa"}
            </p>
          </div>
          {oportunidadesHref && (
            <Link
              href={oportunidadesHref}
              className="rounded-full border border-lime/40 bg-lime/10 px-3 py-1.5 text-[11px] font-bold text-lime hover:bg-lime/15"
            >
              Ver oportunidades filtradas →
            </Link>
          )}
        </div>
        <ul className="mt-3 space-y-2">
          {insights.portals.map((p) => (
            <li key={p.key} className="flex items-center gap-2 text-[11px]">
              <span className="w-24 shrink-0 truncate font-medium text-ink">{p.name}</span>
              <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-deep">
                <span
                  className="block h-full rounded-full bg-mint/70"
                  style={{ width: `${Math.max(8, p.pct)}%` }}
                />
              </span>
              <span className="w-16 shrink-0 text-right tabular-nums text-ink-muted">
                {p.count} · {p.pct}%
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function InsightCard({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: "mint";
}) {
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-3">
      <p className="text-[10px] font-medium uppercase tracking-wide text-ink-muted">{label}</p>
      <p className={`mt-1 text-lg font-bold tabular-nums ${accent === "mint" ? "text-mint" : "text-ink"}`}>
        {value}
      </p>
      {hint ? <p className="mt-0.5 text-[10px] text-ink-muted">{hint}</p> : null}
    </div>
  );
}