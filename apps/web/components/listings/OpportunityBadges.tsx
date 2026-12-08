"use client";

import { canUseValoradaEnHeadline } from "@pi/engine/gate";
import { formatScrapedAgeEs, type ValuationConfidence } from "@/lib/listing/opportunity-metrics";
import type { OpportunityMetrics } from "@/lib/listing/opportunity-metrics";
import type { ScoreBreakdown } from "@/lib/listing/opportunity-score-breakdown";
import { SELLER_KIND_LABEL } from "@/lib/listing/seller-kind";

/**
 * Badges Brasa: una sola forma (pill), un solo peso tipográfico y
 * colores exclusivamente de la paleta. Sin bordes ni tintes ajenos.
 */
const pill =
  "inline-flex items-center rounded-full px-2 py-[3px] text-[10px] font-bold uppercase tracking-[0.06em] leading-none";

export function OpportunityVerifiedBadge() {
  return <span className={`${pill} bg-lime text-lime-ink`}>Oportunidad</span>;
}

export function DiscountPctBadge({ pct }: { pct: number | null | undefined }) {
  if (pct == null || pct < 5) return null;
  return (
    <span
      className={`${pill} max-w-full shrink-0 bg-lime text-lime-ink tabular-nums normal-case whitespace-nowrap`}
    >
      −{Math.round(pct)} %
    </span>
  );
}

export function OpportunityScoreBadge({
  score,
  breakdown,
}: {
  score: number | null | undefined;
  /** Desglose del cálculo: por qué este piso puntúa así. */
  breakdown?: ScoreBreakdown | null;
}) {
  if (score == null) return null;
  if (score === 0 || score === 12) {
    return (
      <span className={`${pill} bg-raised text-ink-muted normal-case`}>Sin analizar</span>
    );
  }
  const tone =
    score >= 75
      ? "bg-mint text-lime-ink"
      : score >= 50
        ? "bg-amber text-lime-ink"
        : "bg-raised text-ink-muted";
  const pillEl = <span className={`${pill} tabular-nums normal-case ${tone}`}>{score}/100</span>;
  if (!breakdown) return pillEl;
  return (
    <span className="group relative inline-flex">
      {pillEl}
      <span
        role="tooltip"
        className="pointer-events-none absolute left-0 top-full z-50 mt-1.5 hidden w-60 rounded-xl border border-line bg-deep p-2.5 text-left shadow-2xl group-hover:block group-focus-within:block"
      >
        <ScoreBreakdownList breakdown={breakdown} />
      </span>
    </span>
  );
}

function ScoreBreakdownList({ breakdown }: { breakdown: ScoreBreakdown }) {
  return (
    <span className="block space-y-1">
      <span className="block text-[9px] font-bold uppercase tracking-[0.14em] text-ink-muted">
        Por qué puntúa {breakdown.total}/100
      </span>
      {breakdown.parts.map((p) => (
        <span key={p.label} className="flex items-baseline justify-between gap-2 text-[11px]">
          <span className="text-ink-muted">{p.label}</span>
          <span
            className={`shrink-0 font-bold tabular-nums ${p.points >= 0 ? "text-lime" : "text-clay"}`}
          >
            {p.points > 0 ? "+" : ""}
            {p.points}
          </span>
        </span>
      ))}
    </span>
  );
}

export function SellerKindBadge({ kind }: { kind: OpportunityMetrics["sellerKind"] }) {
  if (kind === "unknown") return null;
  const styles: Record<string, string> = {
    bank: "bg-mint/15 text-mint",
    agency: "bg-ink/10 text-ink",
    private: "bg-ink/10 text-ink",
    auction: "bg-raised text-ink",
  };
  return (
    <span className={`${pill} ${styles[kind] ?? styles.agency}`}>{SELLER_KIND_LABEL[kind]}</span>
  );
}

export function ValuationSnippet({
  price,
  valuationMid,
  valuationLow,
  valuationHigh,
  discountPct,
}: {
  price: number;
  valuationMid: number | null;
  valuationLow?: number | null;
  valuationHigh?: number | null;
  discountPct: number | null;
}) {
  if (valuationMid == null) return null;
  const range =
    valuationLow != null && valuationHigh != null
      ? `${Math.round(valuationLow).toLocaleString("es-ES")}–${Math.round(valuationHigh).toLocaleString("es-ES")} €`
      : null;
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs">
      <span className="text-[19px] font-extrabold leading-none tabular-nums tracking-tight text-ink">
        {price.toLocaleString("es-ES")} <span className="text-xs font-semibold text-ink-muted">€</span>
      </span>
      <span className="tabular-nums text-ink-muted">
        ≈ <span className="font-semibold text-ink">{valuationMid.toLocaleString("es-ES")} €</span> valoración
      </span>
      {discountPct != null && discountPct > 3 && (
        <span
          data-testid="ficha-discount-pct"
          data-discount-pct={Math.round(discountPct)}
          className={`${pill} bg-lime/15 tabular-nums text-lime normal-case`}
        >
          −{discountPct.toFixed(0)} % bajo valor
        </span>
      )}
      {discountPct != null && discountPct < -3 && (
        <span className={`${pill} bg-raised tabular-nums text-ink normal-case`}>
          +{Math.abs(discountPct).toFixed(0)} % sobre valor
        </span>
      )}
      {range && <span className="w-full text-[10px] text-ink-muted/70">Horquilla habitual: {range}</span>}
    </div>
  );
}

/**
 * Marquesina de valoración: "Pagas X € por un piso valorado en Y €".
 */
export function PriceVsValuationHeadline({
  price,
  valuationMid,
  valuationLow,
  valuationHigh,
  discountPct,
  valuationConfidence = "low",
  propertyLabel = "esta vivienda",
}: {
  price: number;
  valuationMid: number | null;
  valuationLow?: number | null;
  valuationHigh?: number | null;
  discountPct: number | null;
  valuationConfidence?: ValuationConfidence;
  propertyLabel?: string;
}) {
  const fmt = (n: number) => Math.round(n).toLocaleString("es-ES");
  if (valuationMid == null || !canUseValoradaEnHeadline(valuationConfidence)) {
    return <p className="text-3xl font-extrabold tabular-nums tracking-tight text-ink">{fmt(price)} €</p>;
  }
  const under = discountPct != null && discountPct > 0;
  const range =
    valuationLow != null && valuationHigh != null
      ? `${fmt(valuationLow)}–${fmt(valuationHigh)} €`
      : `${fmt(valuationMid)} €`;
  return (
    <div className="max-w-full space-y-1">
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-2xl font-extrabold leading-snug tracking-tight text-ink sm:text-3xl">
        <span>
          <span className="tabular-nums">{fmt(price)} €</span>
          <span className="ml-1 text-lg font-semibold text-ink-muted">precio de anuncio</span>
        </span>
        {valuationConfidence === "high" && under ? (
          <span className="min-w-0 text-lg sm:text-xl">
            Pagas este precio por {propertyLabel} valorada en{" "}
            <span className="tabular-nums text-lime">{fmt(valuationMid)} €</span>
          </span>
        ) : (
          <span className="min-w-0 text-base font-semibold text-ink-muted sm:text-lg">
            Valoración orientativa <span className="tabular-nums text-ink">{range}</span>
          </span>
        )}
        {under && discountPct != null && (
          <span className="inline-flex max-w-full shrink-0 rounded-full bg-lime px-2.5 py-0.5 text-sm font-bold tabular-nums text-lime-ink">
            −{Math.round(discountPct)} %
          </span>
        )}
      </p>
      <p className="text-xs text-ink-muted">
        <a href="/metodologia" className="text-lime hover:underline">
          Cómo se calcula
        </a>
        {" · "}
        estadística de zona y comparables cuando hay muestra suficiente.
      </p>
    </div>
  );
}

export function ScrapedAgeLabel({ metrics }: { metrics: OpportunityMetrics | null | undefined }) {
  const label = formatScrapedAgeEs(metrics?.scrapedAgeDays ?? null);
  if (!label) return null;
  return <span className="text-[10px] text-ink-muted"> · {label}</span>;
}
