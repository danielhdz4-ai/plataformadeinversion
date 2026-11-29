import { classifySellerKind, type SellerKind } from "@/lib/listing/seller-kind";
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
}): Pick<
  OpportunityMetrics,
  "valuationMid" | "valuationLow" | "valuationHigh" | "discountPct" | "valuationConfidence"
> {
  const { price, sqm, summary } = input;
  const notary = summary?.notary;
  const cpM2 = summary?.neighborhood.cpAvgPriceM2 ?? notary?.priceM2 ?? null;
  /**
   * Ajustes de realismo (antes salían valoraciones por encima del mercado real):
   *  - `medianM2`: €/m² mediana de los anuncios del CP (no la media, que la
   *    distorsionan anuncios raros). Un anuncio nunca vale más que la referencia alta.
   *  - El notariado publicado por los portales suele ser la media de compraventas de
   *    TODO el municipio/distrito; se corrige con un factor conservador.
   */
  const medianM2 = summary?.neighborhood.listingPriceM2Median ?? null;
  const NOTARY_TO_MARKET = 0.92;

  let valuationMid: number | null = null;
  let confidence: ValuationConfidence = "low";
  let refM2: number | null = null;

  if (notary?.avgPrice != null && notary.avgPrice > 0 && sqm != null && notary.avgSurface != null && notary.avgSurface > 0) {
    refM2 = (notary.avgPrice / notary.avgSurface) * NOTARY_TO_MARKET;
    // Confianza media: el notariado es de ámbito municipal, no de barrio.
    confidence = "medium";
  } else if (notary?.priceM2 != null && notary.priceM2 > 0) {
    refM2 = notary.priceM2 * NOTARY_TO_MARKET;
    confidence = "medium";
  } else if (cpM2 != null && cpM2 > 0) {
    refM2 = cpM2;
    confidence = "low";
  }

  /**
   * Referencia €/m². Prioridad:
   *   1. Notariado del CP, pero solo si es coherente con el inventario del CP (±25 %).
   *   2. Mediana del propio CP (la referencia más fiable y actualizada).
   *   3. Media del CP / notariado suelto (último recurso, confianza baja).
   */
  if (notary?.priceM2 != null && notary.priceM2 > 0 && medianM2 != null && medianM2 > 0) {
    const ratio = notary.priceM2 / medianM2;
    if (ratio > 1.25 || ratio < 0.8) {
      refM2 = null;
      confidence = "low";
    }
  }
  if (refM2 == null && medianM2 != null && medianM2 > 0) refM2 = medianM2;
  if (refM2 == null && cpM2 != null && cpM2 > 0) refM2 = cpM2;

  /**
   * Caso especial: el anuncio tiene una superficie implausible (849 €/m² en un barrio
   * de 3.398 €/m²). La valoración con esa superficie sería un chollo falso. Manda el
   * precio: una vivienda no vale menos de la mitad de lo que se pide.
   */
  if (refM2 != null && sqm != null && sqm > 0 && refM2 < price / sqm / 1.6) {
    refM2 = price / sqm;
    confidence = "low";
  }

  if (refM2 != null && sqm != null && sqm > 0) {
    valuationMid = refM2 * sqm;
  } else if (refM2 != null && summary?.notary?.avgPrice != null) {
    valuationMid = Number(summary.notary.avgPrice);
    confidence = "low";
  }

  if (valuationMid == null || !Number.isFinite(valuationMid) || valuationMid <= 0) {
    return {
      valuationMid: null,
      valuationLow: null,
      valuationHigh: null,
      discountPct: null,
      valuationConfidence: "low",
    };
  }

  const discountPct = ((valuationMid - price) / valuationMid) * 100;

  /**
   * Descarte de artefactos. Tras triangulación (notariado × mediana de anuncios del CP),
   * una desviación >35 % respecto al precio de anuncio es casi siempre un error de datos
   * (m² mal declarados, activos raros, CP del portal equivocado) — no una ganga.
   * Antes se presentaban descuentos de 60 % con 330.000 € en un CP de 3.865 €/m².
   */
  const deviation = Math.abs(discountPct);
  if (deviation > 35) {
    return {
      valuationMid: null,
      valuationLow: null,
      valuationHigh: null,
      discountPct: null,
      valuationConfidence: confidence,
    };
  }
  if (confidence === "low" && deviation > 24) {
    return {
      valuationMid: null,
      valuationLow: null,
      valuationHigh: null,
      discountPct: null,
      valuationConfidence: "low",
    };
  }

  const spread = confidence === "medium" ? 0.18 : 0.22;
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
  price?: number | null;
  sqm?: number | null;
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
  /**
   * Atractivo de entrada: inmuebles baratos pero habitables («chollos» de 25–60 k €).
   * Es lo que un inversor busca a nivel nacional cuando aún no hay valoración fina.
   */
  if (parts.price != null && parts.price >= 15_000) {
    hasSignal = true;
    if (parts.price <= 45_000) score += 16;
    else if (parts.price <= 60_000) score += 12;
    else if (parts.price <= 85_000) score += 7;
    else if (parts.price <= 120_000) score += 3;
  }
  if (parts.sqm != null && parts.sqm > 0 && parts.sqm < 35) score -= 12;
  const conf = String(parts.rentConfidence ?? "").toLowerCase();
  if (conf === "high") score += 8;
  else if (conf === "medium") score += 4;

  if (!hasSignal) return null;
  return clamp(Math.round(score), 0, 100);
}

export function computeOpportunityMetrics(
  listing: OpportunityListingInput,
  summary?: ListingSummary | null
): OpportunityMetrics {
  const sqm = listing.sqm ?? null;
  const val = resolveValuation({ price: listing.price, sqm, summary });
  const rentConfidence = summary?.roi.rentConfidence ?? listing.rentConfidence ?? null;
  const comparables = summary?.roi.comparablesCount ?? null;
  const rawRoi = summary?.roi.grossRoiPct ?? listing.roi ?? null;
  /**
   * ROI honesto: un alquiler estimado sin comparables fiables (o con confianza baja)
   * no entra en el score ni se presenta como rentabilidad. Antes inflaba el ranking.
   */
  const trustedRent =
    rentConfidence === "high" ||
    (rentConfidence === "medium" && (summary?.roi.rentBasis ?? (comparables ?? 0) > 0) !== "none");
  const grossRoi = rawRoi != null && trustedRent ? rawRoi : null;
  const age = scrapedAgeDays(listing.scrapedAt);
  const opportunityScore = computeOpportunityScore({
    discountPct: val.discountPct,
    grossRoiPct: grossRoi,
    vsCpPct: summary?.neighborhood.vsCpPct ?? null,
    scrapedAgeDays: age,
    rentConfidence: trustedRent ? rentConfidence : "low",
    price: listing.price,
    sqm,
  });

  return {
    sellerKind: classifySellerKind(listing),
    ...val,
    opportunityScore,
    scrapedAgeDays: age,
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
