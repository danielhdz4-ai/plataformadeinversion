import type { AnalysisContext, ListingInput, ValuationResult } from "./types.js";
import { resolveSqm } from "./resolve-sqm.js";

/**
 * Valoración v2 (F1: estructura + anclas mínimas; comps completos en F2).
 * Sin comparables de venta en ctx → null + reason (no inventar 1,6× clamp).
 */
export function valuate(listing: ListingInput, ctx: AnalysisContext): ValuationResult {
  const { sqm, flags, confidencePenalty } = resolveSqm(listing);
  const price = listing.price;
  const empty: ValuationResult = {
    valuationLow: null,
    valuationMid: null,
    valuationHigh: null,
    valuationMethod: "insufficient",
    valuationNComps: 0,
    valuationDispersion: null,
    valuationConfidence: "C",
    discountMidPct: null,
    discountConservativePct: null,
    discountVerified: false,
    reason: null,
  };

  if (sqm == null) {
    return { ...empty, reason: "Sin superficie fiable" };
  }

  const comps = (ctx.saleComps ?? []).filter((c) => c.sqm != null && c.sqm > 0);
  if (comps.length >= 4) {
    const perM2 = comps.map((c) => c.price / c.sqm!);
    perM2.sort((a, b) => a - b);
    const p25 = percentile(perM2, 25);
    const p50 = percentile(perM2, 50);
    const p75 = percentile(perM2, 75);
    const dispersion = mad(perM2, p50);
    const low = Math.round(p25 * sqm);
    const mid = Math.round(p50 * sqm);
    const high = Math.round(p75 * sqm);
    const conf: ValuationResult["valuationConfidence"] =
      comps.length >= 8 && dispersion != null && dispersion < 0.12 && !confidencePenalty
        ? "A"
        : comps.length >= 4
          ? "B"
          : "C";
    const discountMidPct = mid > 0 ? ((mid - price) / mid) * 100 : null;
    const discountConservativePct = low > 0 ? ((low - price) / low) * 100 : null;
    const verified =
      discountConservativePct != null &&
      discountConservativePct > 0 &&
      (conf === "A" || conf === "B") &&
      !flags.includes("sqm_mismatch");
    return {
      valuationLow: low,
      valuationMid: mid,
      valuationHigh: high,
      valuationMethod: "sale_comps",
      valuationNComps: comps.length,
      valuationDispersion: dispersion,
      valuationConfidence: conf,
      discountMidPct: round1(discountMidPct),
      discountConservativePct: round1(discountConservativePct),
      discountVerified: verified,
      reason: null,
    };
  }

  const notary = ctx.notary;
  if (notary?.priceM2 != null && notary.priceM2 > 0) {
    const mid = Math.round(notary.priceM2 * sqm);
    const spread = 0.15;
    const low = Math.round(mid * (1 - spread));
    const high = Math.round(mid * (1 + spread));
    const ops = notary.operationsCount ?? 0;
    const conf: ValuationResult["valuationConfidence"] =
      ops >= 20 && !notary.esEstimado && !confidencePenalty ? "B" : "C";
    const discountMidPct = mid > 0 ? ((mid - price) / mid) * 100 : null;
    const discountConservativePct = low > 0 ? ((low - price) / low) * 100 : null;
    if (discountMidPct != null && discountMidPct > 30 && conf === "C") {
      return {
        ...empty,
        valuationMethod: "cp_m2",
        reason: "Descuento > 30 % con confianza C (por revisar)",
      };
    }
    return {
      valuationLow: low,
      valuationMid: mid,
      valuationHigh: high,
      valuationMethod: "notary",
      valuationNComps: ops,
      valuationDispersion: null,
      valuationConfidence: conf,
      discountMidPct: round1(discountMidPct),
      discountConservativePct: round1(discountConservativePct),
      discountVerified: false,
      reason: ops < 4 ? "Notariado: pocas operaciones en CP" : null,
    };
  }

  if (ctx.cpSaleM2 != null && ctx.cpSaleM2 > 0) {
    const mid = Math.round(ctx.cpSaleM2 * sqm);
    const discountMidPct = mid > 0 ? ((mid - price) / mid) * 100 : null;
    return {
      valuationLow: Math.round(mid * 0.85),
      valuationMid: mid,
      valuationHigh: Math.round(mid * 1.15),
      valuationMethod: "cp_m2",
      valuationNComps: 0,
      valuationDispersion: null,
      valuationConfidence: "C",
      discountMidPct: round1(discountMidPct),
      discountConservativePct: null,
      discountVerified: false,
      reason: "Solo €/m² agregado del CP (F2 añadirá elasticidad por tamaño)",
    };
  }

  return { ...empty, reason: "Sin comparables ni ancla notarial" };
}

function percentile(sortedAsc: number[], p: number): number {
  if (!sortedAsc.length) return 0;
  const i = Math.min(sortedAsc.length - 1, Math.max(0, Math.floor((p / 100) * (sortedAsc.length - 1))));
  return sortedAsc[i]!;
}

function mad(values: number[], median: number): number | null {
  if (values.length < 3) return null;
  const devs = values.map((v) => Math.abs(v - median)).sort((a, b) => a - b);
  return percentile(devs, 50) / (median || 1);
}

function round1(n: number | null): number | null {
  if (n == null || !Number.isFinite(n)) return null;
  return Math.round(n * 10) / 10;
}