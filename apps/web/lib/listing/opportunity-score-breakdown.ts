import type { OpportunityMetrics } from "@/lib/listing/opportunity-metrics";

export type ScoreBreakdownPart = { label: string; points: number };
export type ScoreBreakdown = { total: number; parts: ScoreBreakdownPart[] };

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

/**
 * Replica exacta de `computeOpportunityScore` pero devolviendo el desglose,
 * para explicar al usuario de dónde sale cada punto.
 */
export function explainOpportunityScore(parts: {
  discountPct: number | null;
  grossRoiPct: number | null;
  vsCpPct: number | null;
  scrapedAgeDays: number | null;
  rentConfidence: string | null;
  priceDropPct?: number | null;
  yearBuilt?: number | null;
}): ScoreBreakdown | null {
  const out: ScoreBreakdownPart[] = [];
  let score = 0;
  let hasSignal = false;

  if (parts.discountPct != null) {
    hasSignal = true;
    const p = clamp(parts.discountPct, -15, 35) * 1.1;
    score += p;
    out.push({ label: `Descuento ${Math.round(parts.discountPct)} %`, points: Math.round(p) });
  }
  if (parts.grossRoiPct != null && parts.grossRoiPct > 0) {
    hasSignal = true;
    const p = clamp(parts.grossRoiPct, 0, 18) * 2.2;
    score += p;
    out.push({ label: `ROI bruto ${parts.grossRoiPct.toFixed(1)} %`, points: Math.round(p) });
  }
  if (parts.vsCpPct != null && parts.vsCpPct < 0) {
    hasSignal = true;
    const p = clamp(-parts.vsCpPct, 0, 25) * 0.8;
    score += p;
    out.push({ label: `Precio vs CP ${Math.round(parts.vsCpPct)} %`, points: Math.round(p) });
  }
  if (parts.scrapedAgeDays != null) {
    hasSignal = true;
    let p = -22;
    if (parts.scrapedAgeDays <= 7) p = 12;
    else if (parts.scrapedAgeDays <= 21) p = 6;
    else if (parts.scrapedAgeDays <= 45) p = 1;
    else if (parts.scrapedAgeDays <= 90) p = -8;
    else if (parts.scrapedAgeDays <= 180) p = -14;
    score += p;
    out.push({ label: `Frescura ${parts.scrapedAgeDays} d`, points: p });
  }
  const conf = String(parts.rentConfidence ?? "").toLowerCase();
  if (conf === "high") {
    score += 8;
    out.push({ label: "Renta: confianza alta", points: 8 });
  } else if (conf === "medium") {
    score += 4;
    out.push({ label: "Renta: confianza media", points: 4 });
  }
  if (parts.priceDropPct != null && parts.priceDropPct > 0) {
    hasSignal = true;
    const p = clamp(parts.priceDropPct, 0, 20) * 0.9;
    score += p;
    out.push({ label: `Bajada verificada ${Math.round(parts.priceDropPct)} %`, points: Math.round(p) });
  }
  if (parts.yearBuilt != null && parts.yearBuilt > 1850 && parts.yearBuilt <= 1980) {
    hasSignal = true;
    const p = parts.yearBuilt <= 1960 ? 5 : 3;
    score += p;
    out.push({ label: `Edificio ${parts.yearBuilt}`, points: p });
  }

  if (!hasSignal) return null;
  return {
    total: clamp(Math.round(score), 0, 100),
    parts: out.filter((p) => p.points !== 0),
  };
}

export function scoreBreakdownFromMetrics(
  metrics: OpportunityMetrics,
  extra?: { roiPct?: number | null; vsCpPct?: number | null; yearBuilt?: number | null; rentConfidence?: string | null }
): ScoreBreakdown | null {
  return explainOpportunityScore({
    discountPct: metrics.discountPct,
    grossRoiPct: extra?.roiPct ?? null,
    vsCpPct: extra?.vsCpPct ?? null,
    scrapedAgeDays: metrics.scrapedAgeDays,
    rentConfidence: extra?.rentConfidence ?? null,
    priceDropPct: metrics.priceDropPct ?? null,
    yearBuilt: extra?.yearBuilt ?? null,
  });
}
