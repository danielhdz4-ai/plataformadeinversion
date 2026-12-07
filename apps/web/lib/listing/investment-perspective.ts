import { qualifiesAsOpportunity } from "@/lib/listing/opportunity-qualify";
import {
  CLOSING_COST_FIXED,
  CLOSING_COST_PCT,
  computeDealNumbers,
  type DealNumbers,
} from "@/lib/listing/deal-numbers";
import type { ListingSummary } from "@/lib/listing/summary-types";

export type InvestorAxisId =
  | "price_vs_market"
  | "profitability"
  | "demographics"
  | "growth"
  | "data_risk";

export type InvestorAxis = {
  id: InvestorAxisId;
  label: string;
  score: number;
  hint?: string;
};

export type InvestmentPerspective = {
  globalScore: number;
  axes: InvestorAxis[];
  strengths: string[];
  weaknesses: string[];
  /** Opinión editorial Radar Inversión (1–2 frases). */
  verdict: string;
  qualifiesAsOpportunity: boolean;
  lowProfitability: boolean;
  renovation: {
    estimateEurLow: number;
    estimateEurHigh: number;
    estimateEurMid: number;
    scopeLabel: string;
    workItems: string[];
  };
  cash: {
    purchase: number;
    tax: number;
    closing: number;
    renovationMid: number;
    totalInvested: number;
  };
  roiGrossPct: number | null;
  roiAfterRenovationGrossPct: number | null;
  deal: DealNumbers;
};

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function scorePriceVsMarket(summary: ListingSummary): InvestorAxis {
  const disc = summary.opportunity.discountPct;
  const vs = summary.neighborhood.vsCpPct;
  let score = 50;
  if (disc != null) score = clamp(50 + disc * 1.4, 0, 100);
  else if (vs != null) score = clamp(50 - vs * 1.2, 0, 100);
  return {
    id: "price_vs_market",
    label: "Precio vs mercado",
    score: Math.round(score),
    hint: disc != null ? `Descuento orientativo ${disc.toFixed(1)} %` : vs != null ? `Vs CP ${vs.toFixed(1)} %` : undefined,
  };
}

function scoreProfitability(roi: number | null): InvestorAxis {
  const score =
    roi == null || roi <= 0 ? 12 : clamp(roi * 9, 0, 100);
  return {
    id: "profitability",
    label: "Rentabilidad",
    score: Math.round(score),
    hint: roi != null ? `ROI bruto ${roi.toFixed(2)} %` : "Sin renta defendible",
  };
}

function scoreDemographics(summary: ListingSummary): InvestorAxis {
  const d = summary.demographics;
  if (d && !("note" in d)) {
    let score = 50;
    if (d.meanNetIncomeEur != null) {
      if (d.meanNetIncomeEur >= 14_000) score += 18;
      else if (d.meanNetIncomeEur >= 11_000) score += 8;
      else score -= 12;
    }
    if (d.unemploymentPct != null) {
      if (d.unemploymentPct <= 12) score += 10;
      else if (d.unemploymentPct >= 22) score -= 10;
    }
    if (d.tertiaryEducationPct != null && d.tertiaryEducationPct >= 35) score += 6;
    return {
      id: "demographics",
      label: "Demografía",
      score: clamp(Math.round(score), 0, 100),
    };
  }
  return { id: "demographics", label: "Demografía", score: 45, hint: "Datos INE limitados en esta zona" };
}

function priceEvolutionVerifiedForScore(summary: ListingSummary): boolean {
  const pe = summary.priceEvolution;
  if (pe.displayable === false) return false;
  if (summary.notary?.esEstimado) return false;
  return pe.saleM2.length >= 2 && Math.abs(pe.saleChangePct) >= 0.05;
}

function scoreGrowth(summary: ListingSummary): InvestorAxis {
  if (!priceEvolutionVerifiedForScore(summary)) {
    return {
      id: "growth",
      label: "Potencial de crecimiento",
      score: 50,
      hint: "Sin serie de mercado verificada en este CP",
    };
  }
  const saleCh = summary.priceEvolution.saleChangePct;
  let score = 52;
  if (Number.isFinite(saleCh)) score = clamp(50 + saleCh * 1.5, 0, 100);
  if (summary.opportunity.discountPct != null && summary.opportunity.discountPct > 5) score += 8;
  return {
    id: "growth",
    label: "Potencial de crecimiento",
    score: Math.round(clamp(score, 0, 100)),
    hint: `Tendencia venta ${saleCh > 0 ? "+" : ""}${saleCh.toFixed(1)} %`,
  };
}

function scoreDataRisk(summary: ListingSummary): InvestorAxis {
  let score = 72;
  if (summary.sqmMismatchPct != null && Math.abs(summary.sqmMismatchPct) > 25) score -= 18;
  if (summary.roi.rentConfidence === "low" || summary.roi.comparablesCount < 3) score -= 22;
  if (summary.roi.rentConfidence === "high") score += 10;
  if (summary.notary?.esEstimado) score -= 8;
  if (summary.opportunity.valuationConfidence === "high") score += 6;
  return {
    id: "data_risk",
    label: "Calidad del dato",
    score: clamp(Math.round(score), 0, 100),
    hint: "Más alto = más confianza en las cifras mostradas",
  };
}

function renovationHeuristic(summary: ListingSummary, price: number, sqm: number | null | undefined) {
  const year = summary.catastralYearBuilt ?? null;
  const eurPerM2Low = year != null && year < 1980 ? 120 : 80;
  const eurPerM2High = year != null && year < 1980 ? 220 : 180;
  const surface = sqm && sqm > 0 ? sqm : summary.notary?.avgSurface ?? 70;
  const low = Math.round(surface * eurPerM2Low);
  const high = Math.round(surface * eurPerM2High);
  const mid = Math.round((low + high) / 2);
  const scopeLabel =
    year != null && year < 1980 ? "Reforma media (cocina/baño)" : "Retoque estético";
  const workItems =
    year != null && year < 1980
      ? ["Actualizar cocina y baño", "Suelos y pintura", "Electricidad si procede", "ITE/comunidad a revisar"]
      : ["Pintar paredes", "Refrescar cocina", "Actualizar grifería baño", "Pequeños arreglos estéticos"];
  if (price < 60_000) {
    return { estimateEurLow: Math.min(low, 6000), estimateEurHigh: Math.min(high, 15000), estimateEurMid: mid, scopeLabel, workItems };
  }
  return { estimateEurLow: low, estimateEurHigh: high, estimateEurMid: mid, scopeLabel, workItems };
}

function buildStrengths(summary: ListingSummary, price: number): string[] {
  const out: string[] = [];
  const o = summary.opportunity;
  if (o.discountPct != null && o.discountPct >= 5) {
    out.push(`Precio un ${o.discountPct.toFixed(1)} % por debajo de la valoración orientativa.`);
  }
  if (summary.neighborhood.vsCpPct != null && summary.neighborhood.vsCpPct < -3) {
    out.push(
      `€/m² un ${Math.abs(summary.neighborhood.vsCpPct).toFixed(1)} % por debajo de la media del código postal.`
    );
  }
  if (summary.serpavi?.vsEstimatedRentPct != null && summary.serpavi.vsEstimatedRentPct < -5) {
    out.push("Renta estimada por debajo de la mediana SERPAVI del municipio (contratos declarados).");
  }
  if (summary.roi.rentConfidence === "high" && summary.roi.comparablesCount >= 5) {
    out.push(`${summary.roi.comparablesCount} comparables de alquiler en la zona.`);
  }
  if (o.priceDropPct != null && o.priceDropPct > 3) {
    out.push(`Bajada de precio verificada del ${o.priceDropPct.toFixed(1)} %.`);
  }
  if (priceEvolutionVerifiedForScore(summary) && summary.priceEvolution.saleChangePct > 5) {
    out.push(`Tendencia de venta en el CP: +${summary.priceEvolution.saleChangePct.toFixed(1)} % en la serie mostrada.`);
  }
  if (out.length === 0) out.push("Activo dentro de rangos habituales; conviene contrastar visita y registros.");
  return out.slice(0, 5);
}

function buildWeaknesses(summary: ListingSummary, roi: number | null): string[] {
  const out: string[] = [];
  if (roi == null || roi < 4) {
    out.push(
      roi == null
        ? "Rentabilidad bruta no defendible con los comparables actuales."
        : `Rentabilidad bruta baja (${roi.toFixed(2)} %): difícil encajar en buy-to-let clásico.`
    );
  } else if (roi < 5.5) {
    out.push(`ROI moderado (${roi.toFixed(2)} %): puede no compensar reforma y vacío.`);
  }
  if (summary.neighborhood.vsCpPct != null && summary.neighborhood.vsCpPct > 8) {
    out.push(`Precio por m² +${summary.neighborhood.vsCpPct.toFixed(1)} % sobre la media del CP.`);
  }
  const d = summary.demographics;
  if (d && !("note" in d)) {
    if (d.meanNetIncomeEur != null && d.meanNetIncomeEur < 11_000) {
      out.push(`Renta media del entorno modesta (${Math.round(d.meanNetIncomeEur).toLocaleString("es-ES")} €).`);
    }
    if (d.unemploymentPct != null && d.unemploymentPct >= 18) {
      out.push(`Desempleo elevado en la sección (${d.unemploymentPct.toFixed(1)} %).`);
    }
  }
  if (summary.roi.rentConfidence !== "high") {
    out.push("Confianza de la renta estimada limitada: valida alquileres reales del barrio.");
  }
  if (summary.sqmMismatchPct != null && Math.abs(summary.sqmMismatchPct) > 30) {
    out.push("Superficie del anuncio muy distinta al Catastro: revisar valoración.");
  }
  return out.slice(0, 5);
}

function buildVerdict(
  qualifies: boolean,
  lowProfit: boolean,
  roi: number | null,
  strategy: "buy" | "caution" | "pass"
): string {
  if (strategy === "pass" || (roi != null && roi < 3.5)) {
    return lowProfit
      ? "No priorizamos este activo en el radar de rentabilidad, pero el desglose sirve para decidir si compensa reforma, negociación o descartar."
      : "Operación poco atractiva en rentabilidad inmediata; solo tendría sentido con revalorización fuerte o compra para uso propio.";
  }
  if (qualifies) {
    return "Encaja en nuestro radar de oportunidades: combina precio defendible y renta estimable. Siguiente paso: visita, nota simple y comparar financiación.";
  }
  return "Inmueble analizable pero no destacado: útil como testigo de mercado o si buscas ubicación concreta con descuento en negociación.";
}

export function computeInvestmentPerspective(
  summary: ListingSummary,
  price: number
): InvestmentPerspective {
  const roi = summary.roi.grossRoiPct;
  const axes = [
    scorePriceVsMarket(summary),
    scoreDemographics(summary),
    scoreGrowth(summary),
    scoreProfitability(roi),
    scoreDataRisk(summary),
  ];
  const axisMean = Math.round(
    axes.reduce((a, x) => a + x.score, 0) / Math.max(1, axes.length)
  );
  const globalScore =
    summary.opportunity.engineV2 && summary.opportunity.opportunityScore != null
      ? summary.opportunity.opportunityScore
      : axisMean;
  const qualifies = qualifiesAsOpportunity(summary.opportunity, roi, price);
  const lowProfitability = roi == null || roi < 4.5;
  const renovation = renovationHeuristic(summary, price, summary.sqm);
  const taxPct = summary.roi.purchaseTaxPct;
  const tax = price * (taxPct / 100);
  const closing = price * CLOSING_COST_PCT + CLOSING_COST_FIXED;
  const totalInvested = price + tax + closing + renovation.estimateEurMid;
  const rent = summary.roi.rentEstMonthly;
  const roiAfter =
    rent != null && totalInvested > 0 ? ((rent * 12) / totalInvested) * 100 : null;

  const deal = computeDealNumbers({
    price,
    taxPct,
    taxAmount: tax,
    rentMonthly: rent,
    cashInvested: totalInvested,
  });

  const strategy: "buy" | "caution" | "pass" =
    roi == null || roi < 3.5 ? "pass" : qualifies ? "buy" : "caution";

  return {
    globalScore,
    axes,
    strengths: buildStrengths(summary, price),
    weaknesses: buildWeaknesses(summary, roi),
    verdict: buildVerdict(qualifies, lowProfitability, roi, strategy),
    qualifiesAsOpportunity: qualifies,
    lowProfitability,
    renovation,
    cash: {
      purchase: price,
      tax,
      closing,
      renovationMid: renovation.estimateEurMid,
      totalInvested,
    },
    roiGrossPct: roi,
    roiAfterRenovationGrossPct: roiAfter,
    deal,
  };
}