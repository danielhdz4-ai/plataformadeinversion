import { shouldPublishCpValuation } from "@pi/engine/gate";
import { classifySellerKind, type SellerKind } from "@/lib/listing/seller-kind";
import { displayDiscountFromValuationMid } from "@/lib/listing/showcase-surface-policy";
import type { ListingSummary } from "@/lib/listing/summary-types";

export type ValuationConfidence = "high" | "medium" | "low";

export type OpportunityMetrics = {
  sellerKind: SellerKind;
  valuationMid: number | null;
  valuationLow: number | null;
  valuationHigh: number | null;
  /** Positivo = precio por debajo de la valoración orientativa (%) */
  discountPct: number | null;
  opportunityScore: number | null;
  valuationConfidence: ValuationConfidence;
  scrapedAgeDays: number | null;
  /** Edificio antiguo (<= 1980): potencial de reforma y subida de valor. */
  renovationPotential?: boolean | null;
  /** Bajada de precio verificada (%). */
  priceDropPct?: number | null;
  engineV2?: boolean;
  discountVerified?: boolean;
  needsReview?: boolean;
  dataConfidence?: string | null;
};

export type OpportunityListingInput = {
  price: number;
  sqm?: number | null;
  roi?: number | null;
  sourcePortal?: string | null;
  title?: string | null;
  sourceUrl?: string | null;
  scrapedAt?: string | null;
  rentConfidence?: string | null;
  yearBuilt?: number | null;
  propertyKind?: string | null;
  /** Bajada verificada precalculada en `listings.price_drop_pct` (fallback a summary). */
  priceDropPct?: number | null;
};

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function scrapedAgeDays(scrapedAt: string | null | undefined): number | null {
  if (!scrapedAt) return null;
  const t = Date.parse(scrapedAt);
  if (!Number.isFinite(t)) return null;
  return Math.max(0, Math.floor((Date.now() - t) / (86400 * 1000)));
}

/** Valoración orientativa a partir de notariado / €/m² del CP. */
export function resolveValuation(input: {
  price: number;
  sqm: number | null;
  summary: ListingSummary | null | undefined;
  title?: string | null;
  propertyKind?: string | null;
}): Pick<
  OpportunityMetrics,
  "valuationMid" | "valuationLow" | "valuationHigh" | "discountPct" | "valuationConfidence"
> {
  const { price, sqm, summary, title, propertyKind } = input;
  const notary = summary?.notary;
  const cpM2 = summary?.neighborhood?.cpAvgPriceM2 ?? notary?.priceM2 ?? null;
  const hasSqm = sqm != null && sqm > 0;

  let valuationMid: number | null = null;
  let confidence: ValuationConfidence = "low";

  if (
    hasSqm &&
    notary?.avgPrice != null &&
    notary.avgPrice > 0 &&
    notary.avgSurface != null &&
    notary.avgSurface > 0
  ) {
    valuationMid = notary.avgPrice * (sqm / notary.avgSurface);
    confidence = notary.esEstimado ? "medium" : "high";
  } else if (cpM2 != null && hasSqm) {
    valuationMid = cpM2 * sqm;
    // Sin operaciones reales en el CP, el €/m² sale de los propios anuncios: no
    // puede elevar la confianza lo suficiente para publicar un descuento.
    const realOps =
      notary?.operationsCount != null && !notary.esEstimado ? notary.operationsCount : 0;
    confidence = realOps >= 20 ? "medium" : "low";
  }
  // Sin superficie no hay valoración: usar el precio medio del CP convertía
  // cualquier piso pequeño en un «chollo» del 40 %.

  if (valuationMid == null || !Number.isFinite(valuationMid) || valuationMid <= 0) {
    return {
      valuationMid: null,
      valuationLow: null,
      valuationHigh: null,
      discountPct: null,
      valuationConfidence: "low",
    };
  }

  const publishGate = shouldPublishCpValuation({
    sqm,
    title: title ?? null,
    propertyKind: propertyKind ?? null,
    operationsCount: notary?.operationsCount ?? null,
    esEstimado: notary?.esEstimado ?? false,
    comparablesCount: summary?.comparables?.length ?? 0,
  });
  if (!publishGate.publish) {
    return {
      valuationMid: null,
      valuationLow: null,
      valuationHigh: null,
      discountPct: null,
      valuationConfidence: "low",
    };
  }

  const discountPct = ((valuationMid - price) / valuationMid) * 100;

  /** Guardas de cordura: la valoración debe ser creíble frente al precio. */
  const implausible = valuationMid > price * 1.6 || valuationMid < price * 0.45;
  if (implausible || (confidence === "low" && discountPct > 25)) {
    return {
      valuationMid: null,
      valuationLow: null,
      valuationHigh: null,
      discountPct: null,
      valuationConfidence: "low",
    };
  }
  if (confidence !== "high" && discountPct > 38) {
    return {
      valuationMid: null,
      valuationLow: null,
      valuationHigh: null,
      discountPct: null,
      valuationConfidence: confidence,
    };
  }

  const spread = confidence === "high" ? 0.12 : confidence === "medium" ? 0.18 : 0.22;
  const valuationLow = valuationMid * (1 - spread);
  const valuationHigh = valuationMid * (1 + spread);

  return {
    valuationMid: Math.round(valuationMid),
    valuationLow: Math.round(valuationLow),
    valuationHigh: Math.round(valuationHigh),
    discountPct: Math.round(discountPct * 10) / 10,
    valuationConfidence: confidence,
  };
}

export function computeOpportunityScore(parts: {
  discountPct: number | null;
  grossRoiPct: number | null;
  vsCpPct: number | null;
  scrapedAgeDays: number | null;
  rentConfidence: string | null;
  priceDropPct?: number | null;
  yearBuilt?: number | null;
}): number | null {
  let score = 0;
  let hasSignal = false;

  if (parts.discountPct != null) {
    hasSignal = true;
    score += clamp(parts.discountPct, -15, 35) * 1.1;
  }
  if (parts.grossRoiPct != null && parts.grossRoiPct > 0) {
    hasSignal = true;
    score += clamp(parts.grossRoiPct, 0, 18) * 2.2;
  }
  if (parts.vsCpPct != null && parts.vsCpPct < 0) {
    hasSignal = true;
    score += clamp(-parts.vsCpPct, 0, 25) * 0.8;
  }
  if (parts.scrapedAgeDays != null) {
    hasSignal = true;
    if (parts.scrapedAgeDays <= 7) score += 12;
    else if (parts.scrapedAgeDays <= 21) score += 6;
    else if (parts.scrapedAgeDays <= 45) score += 1;
    else if (parts.scrapedAgeDays <= 90) score -= 8;
    else if (parts.scrapedAgeDays <= 180) score -= 14;
    else score -= 22;
  }
  const conf = String(parts.rentConfidence ?? "").toLowerCase();
  if (conf === "high") score += 8;
  else if (conf === "medium") score += 4;

  // Bajada de precio verificada: el vendedor ya está cediendo, hay margen de negociación.
  if (parts.priceDropPct != null && parts.priceDropPct > 0) {
    hasSignal = true;
    score += clamp(parts.priceDropPct, 0, 20) * 0.9;
  }

  // Edificio anterior a 1981: valor de reforma y suelo urbano consolidado.
  if (parts.yearBuilt != null && parts.yearBuilt > 1850 && parts.yearBuilt <= 1980) {
    hasSignal = true;
    score += parts.yearBuilt <= 1960 ? 5 : 3;
  }

  if (!hasSignal) return null;
  return clamp(Math.round(score), 0, 100);
}

/** Métricas precalculadas del feed/API (motor v2 en `listings` + overlay). */
export function opportunityMetricsFromFeed(input: {
  price: number;
  sqm?: number | null;
  roi?: number | null;
  sourcePortal?: string | null;
  title?: string | null;
  sourceUrl?: string | null;
  scrapedAt?: string | null;
  rentConfidence?: string | null;
  opportunityScore?: number | null;
  discountPct?: number | null;
  valuationMid?: number | null;
  priceDropPct?: number | null;
  engineV2?: boolean;
  discountVerified?: boolean;
  needsReview?: boolean;
  dataConfidence?: string | null;
}): OpportunityMetrics | null {
  if (input.opportunityScore == null && input.discountPct == null) return null;
  const age = scrapedAgeDays(input.scrapedAt);
  const valuationMid = input.valuationMid ?? null;
  return {
    sellerKind: classifySellerKind(input),
    valuationMid,
    valuationLow: null,
    valuationHigh: null,
    discountPct: displayDiscountFromValuationMid(input.price, valuationMid, input.discountPct ?? null),
    opportunityScore: input.opportunityScore ?? null,
    valuationConfidence: input.dataConfidence === "A" ? "high" : input.dataConfidence === "B" ? "medium" : "low",
    scrapedAgeDays: age,
    priceDropPct: input.priceDropPct ?? null,
    engineV2: Boolean(input.engineV2),
    discountVerified: input.discountVerified,
    needsReview: input.needsReview,
    dataConfidence: input.dataConfidence ?? null,
  };
}

export function computeOpportunityMetrics(
  listing: OpportunityListingInput,
  summary?: ListingSummary | null
): OpportunityMetrics {
  const sqm = listing.sqm ?? null;
  const val = resolveValuation({
    price: listing.price,
    sqm,
    summary,
    title: listing.title,
    propertyKind: listing.propertyKind,
  });
  const grossRoi = summary?.roi.grossRoiPct ?? listing.roi ?? null;
  const age = scrapedAgeDays(listing.scrapedAt);
  const dropPct = summary?.priceDrop?.pct ?? listing.priceDropPct ?? null;
  const scoreRaw = computeOpportunityScore({
    discountPct: val.discountPct,
    grossRoiPct: grossRoi,
    vsCpPct: summary?.neighborhood.vsCpPct ?? null,
    scrapedAgeDays: age,
    rentConfidence: summary?.roi.rentConfidence ?? listing.rentConfidence ?? null,
    priceDropPct: dropPct,
    yearBuilt: listing.yearBuilt ?? null,
  });
  /** Entrada accesible (≤ 250k) con alquiler realista: interesa aunque el
   *  descuento notarial sea débil. Sin esto el feed se queda casi vacío. */
  const affordableHighRoi =
    listing.price <= 250_000 &&
    (grossRoi ?? 0) >= 6 &&
    (val.discountPct == null || val.discountPct >= -5)
      ? 58
      : 0;
  const opportunityScore =
    scoreRaw == null ? (affordableHighRoi ? affordableHighRoi : null) : Math.max(scoreRaw, affordableHighRoi);

  const yearBuilt = listing.yearBuilt ?? null;
  const renovationPotential =
    yearBuilt != null && yearBuilt > 1850 && yearBuilt <= 1980 ? true : null;

  return {
    sellerKind: classifySellerKind(listing),
    ...val,
    opportunityScore,
    scrapedAgeDays: age,
    renovationPotential,
    priceDropPct: dropPct,
  };
}

export function formatScrapedAgeEs(days: number | null): string | null {
  if (days == null) return null;
  if (days === 0) return "hoy";
  if (days === 1) return "hace 1 d";
  if (days < 60) return `hace ${days} d`;
  const months = Math.round(days / 30);
  return months === 1 ? "hace 1 mes" : `hace ${months} meses`;
}
