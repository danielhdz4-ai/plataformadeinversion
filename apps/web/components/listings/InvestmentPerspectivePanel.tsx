"use client";

import type { InvestmentPerspective } from "@/lib/listing/investment-perspective";
import { fmtEur } from "@/lib/listing/deal-numbers";

function axisBarColor(score: number): string {
  if (score >= 65) return "bg-lime";
  if (score >= 40) return "bg-amber-400";
  return "bg-red-500/80";
}

function ScoreRing({ score }: { score: number }) {
  const tone = score >= 58 ? "border-lime text-lime" : score >= 40 ? "border-amber-400 text-amber-200" : "border-red-400/80 text-red-300";
  return (
    <div
      className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-full border-2 bg-raised/80 ${tone}`}
      title="Puntuación global Radar"
    >
      <span className="text-base font-bold leading-none tabular-nums">{Math.round(score)}</span>
      <span className="text-[8px] uppercase text-ink-muted">/100</span>
    </div>
  );
}

export function InvestmentPerspectivePanel({
  perspective,
  compact = false,
}: {
  perspective: InvestmentPerspective;
  compact?: boolean;
}) {
  const p = perspective;

  return (
    <section className="brasa-card space-y-3 p-3 sm:p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-lime">
            Punto de vista Radar Inversión
          </p>
          <p className="mt-1 text-sm text-ink-muted">{p.verdict}</p>
          {!p.qualifiesAsOpportunity && (
            <p className="mt-2 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] text-ink-muted">
              {p.lowProfitability
                ? "No figura en el ranking de oportunidades rentables, pero mostramos el desglose completo para tu decisión."
                : "No supera aún los criterios del feed de oportunidades."}
            </p>
          )}
        </div>
        <ScoreRing score={p.globalScore} />
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <BulletCol title="Puntos fuertes" items={p.strengths} tone="ok" />
        <BulletCol title="Puntos débiles" items={p.weaknesses} tone="warn" />
      </div>

      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
          Desglose de la puntuación
        </p>
        <ul className="mt-2 space-y-2">
          {p.axes.map((ax) => (
            <li key={ax.id}>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-ink-muted">{ax.label}</span>
                <span className="font-bold tabular-nums text-ink">{ax.score}/100</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-raised">
                <div
                  className={`h-full rounded-full transition-all ${axisBarColor(ax.score)}`}
                  style={{ width: `${ax.score}%` }}
                />
              </div>
              {ax.hint && <p className="mt-0.5 text-[10px] text-ink-muted/80">{ax.hint}</p>}
            </li>
          ))}
        </ul>
      </div>

      {!compact && (
        <>
          <div className="rounded-xl border border-line bg-surface/80 p-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
              Reforma estimada
            </p>
            <p className="mt-1 text-xl font-extrabold tabular-nums text-lime">
              {fmtEur(p.renovation.estimateEurMid)}
              <span className="ml-2 text-sm font-medium text-ink-muted">
                ({fmtEur(p.renovation.estimateEurLow)} – {fmtEur(p.renovation.estimateEurHigh)})
              </span>
            </p>
            <p className="text-[11px] text-ink-muted">{p.renovation.scopeLabel} · orientativo</p>
            <ul className="mt-2 list-inside list-disc text-[11px] text-ink-muted">
              {p.renovation.workItems.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-line bg-surface/80 p-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
              Estimación de inversión (compraventa + reforma)
            </p>
            <dl className="mt-2 space-y-1.5 text-xs">
              <Row label="Precio de compra" value={fmtEur(p.cash.purchase)} />
              <Row label="Impuestos de compra (ITP)" value={fmtEur(p.cash.tax)} />
              <Row label="Cierre (notaría, registro)" value={fmtEur(p.cash.closing)} />
              <Row label="Reforma (punto medio)" value={fmtEur(p.cash.renovationMid)} />
              <Row label="Efectivo total invertido" value={fmtEur(p.cash.totalInvested)} strong />
            </dl>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3">
              <div>
                <p className="text-[10px] uppercase text-ink-muted">ROI bruto (sin reforma en total)</p>
                <p className="text-lg font-bold tabular-nums text-ink">
                  {p.roiGrossPct != null ? `${p.roiGrossPct.toFixed(2)} %` : "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-ink-muted">ROI tras reforma en total</p>
                <p
                  className={`text-lg font-bold tabular-nums ${
                    p.roiAfterRenovationGrossPct != null && p.roiAfterRenovationGrossPct >= 5
                      ? "text-lime"
                      : "text-ink"
                  }`}
                >
                  {p.roiAfterRenovationGrossPct != null
                    ? `${p.roiAfterRenovationGrossPct.toFixed(2)} %`
                    : "—"}
                </p>
              </div>
            </div>
            <p className="mt-2 text-[10px] leading-snug text-ink-muted/80">
              Estimación con datos del anuncio, notariado/comparables y costes típicos. No es asesoramiento
              financiero.
            </p>
          </div>
        </>
      )}
    </section>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-2">
      <dt className={strong ? "font-semibold text-ink" : "text-ink-muted"}>{label}</dt>
      <dd className={`tabular-nums ${strong ? "font-bold text-ink" : "font-semibold text-ink"}`}>{value}</dd>
    </div>
  );
}

function BulletCol({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: "ok" | "warn";
}) {
  const icon = tone === "ok" ? "✓" : "⚠";
  const color = tone === "ok" ? "text-lime" : "text-amber-300";
  return (
    <div>
      <p className={`text-[10px] font-semibold uppercase ${color}`}>{title}</p>
      <ul className="mt-1 space-y-1">
        {items.map((x) => (
          <li key={x} className="flex gap-1.5 text-[11px] leading-snug text-ink-muted">
            <span className={`shrink-0 ${color}`} aria-hidden>
              {icon}
            </span>
            <span>{x}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}