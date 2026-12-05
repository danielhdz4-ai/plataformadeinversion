import type { AnalysisContext, ListingInput, ValuationResult } from "./types.js";
import { resolveSqm } from "./resolve-sqm.js";
import { selectSaleComps } from "./sale-comps.js";
import { bandFromMedianPerM2, valueFromMedianPerM2, SIZE_ELASTICITY_BETA } from "./size-elasticity.js";
import { canVerifyDiscount } from "./discount-verify.js";
import { shouldPublishCpValuation } from "./valuation-publish-gate.js";

/** Calibración asking→cierre (escritura). Documentado: hipótesis MIVAU ~5–10 %; afinar con medición B. */
export const DEFAULT_ASKING_TO_CLOSE_FACTOR = 0.93;

const NOTARY_PLACEHOLDER_SURFACES = new Set([0, 100]);

/**
 * Valoración v2: comps venta filtrados + elasticidad por m²; sin clamp 1,6×.
 */
function gateValuation(
  listing: ListingInput,
  sqm: number | null,
  nComps: number,
  notary: AnalysisContext["notary"],
  result: ValuationResult
): ValuationResult {
  const publish = shouldPublishCpValuation({
    sqm,
    title: listing.title,
    propertyKind: listing.propertyKind,
    operationsCount: notary?.operationsCount ?? (nComps > 0 ? nComps : null),
    esEstimado: notary?.esEstimado ?? false,
    comparablesCount: nComps,
  });
  if (!publish.publish && result.valuationMid != null) {
    return {
      ...result,
      valuationLow: null,
      valuationMid: null,
      valuationHigh: null,
      discountMidPct: null,
      discountConservativePct: null,
      discountVerified: false,
      reason: publish.reason ?? "Muestra insuficiente para publicar valoración",
    };
  }
  return result;
}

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

  const pool = ctx.saleComps ?? [];
  let comps = selectSaleComps(listing.id, sqm, listing.propertyKind, pool, 4, 0.3);
  if (comps.length < 4) comps = selectSaleComps(listing.id, sqm, listing.propertyKind, pool, 4, 0.45);
  if (comps.length < 3) comps = selectSaleComps(listing.id, sqm, listing.propertyKind, pool, 3, 0.5);
  if (comps.length >= 3) {
    const perM2 = comps.map((c) => c.price / c.sqm!);
    perM2.sort((a, b) => a - b);
    const p25 = percentile(perM2, 25);
    const p50 = percentile(perM2, 50);
    const p75 = percentile(perM2, 75);
    const dispersion = mad(perM2, p50);
    const band = bandFromMedianPerM2(p25, p50, p75, sqm);
    const low = band.low;
    const mid = band.mid;
    const high = band.high;
    const conf: ValuationResult["valuationConfidence"] =
      comps.length >= 8 && dispersion != null && dispersion < 0.12 && !confidencePenalty
        ? "A"
        : comps.length >= 4
          ? "B"
          : comps.length >= 3
            ? "C"
            : "C";
    const discountMidPct = mid > 0 ? ((mid - price) / mid) * 100 : null;
    const discountConservativePct = low > 0 ? ((low - price) / low) * 100 : null;
    const gated = gateValuation(listing, sqm, comps.length, ctx.notary ?? null, {
      valuationLow: low,
      valuationMid: mid,
      valuationHigh: high,
      valuationMethod: "sale_comps",
      valuationNComps: comps.length,
      valuationDispersion: dispersion,
      valuationConfidence: conf,
      discountMidPct: round1(discountMidPct),
      discountConservativePct: round1(discountConservativePct),
      discountVerified: false,
      reason: null,
    });
    const verified = canVerifyDiscount({
      sqm,
      title: listing.title,
      propertyKind: listing.propertyKind,
      operationsCount: ctx.notary?.operationsCount ?? null,
      esEstimado: ctx.notary?.esEstimado ?? false,
      comparablesCount: comps.length,
      price,
      valuationMid: gated.valuationMid,
      valuationConfidence: gated.valuationConfidence,
      discountConservativePct: gated.discountConservativePct,
      needsReview: flags.includes("sqm_mismatch"),
    });
    return { ...gated, discountVerified: verified };
  }

  const notary = ctx.notary;
  const notarySurfaceBad =
    notary?.avgSurface != null && NOTARY_PLACEHOLDER_SURFACES.has(Math.round(notary.avgSurface));
  if (notary?.priceM2 != null && notary.priceM2 > 0 && !notarySurfaceBad) {
    const mid = Math.round(valueFromMedianPerM2(notary.priceM2, sqm));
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
    return gateValuation(listing, sqm, 0, notary, {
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
    });
  }

  if (ctx.cpSaleM2 != null && ctx.cpSaleM2 > 0) {
    const adjustedM2 = ctx.cpSaleM2 * DEFAULT_ASKING_TO_CLOSE_FACTOR;
    const mid = Math.round(valueFromMedianPerM2(adjustedM2, sqm));
    const low = Math.round(valueFromMedianPerM2(adjustedM2 * 0.88, sqm));
    const high = Math.round(valueFromMedianPerM2(adjustedM2 * 1.12, sqm));
    const discountMidPct = mid > 0 ? ((mid - price) / mid) * 100 : null;
    const discountConservativePct = low > 0 ? ((low - price) / low) * 100 : null;
    return gateValuation(listing, sqm, 0, ctx.notary ?? null, {
      valuationLow: low,
      valuationMid: mid,
      valuationHigh: high,
      valuationMethod: "cp_m2",
      valuationNComps: 0,
      valuationDispersion: null,
      valuationConfidence: "C",
      discountMidPct: round1(discountMidPct),
      discountConservativePct: round1(discountConservativePct),
      discountVerified: false,
      reason: "Ancla €/m² CP con elasticidad de tamaño (confianza C)",
    });
  }

  return { ...empty, reason: "Sin comparables ni ancla notarial" };
}

/** Alias público (PROMPT 15): una sola entrada de valoración. */
export const computeValuation = valuate;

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