import { ACTIVE_ENGINE_VERSION } from "@/lib/engine-v2/constants";
import type { ListingAnalysisRow } from "@/lib/engine-v2/load-analysis-map";
import { resolveRentEstMonthly, RENT_MAX, RENT_MIN } from "@/lib/listing/rent-est";

/** Fila `listing_analysis` reconstruida desde las columnas precalculadas de `feed_showcase`. */
export function showcaseRowToAnalysis(row: Record<string, unknown>): ListingAnalysisRow | null {
  const version = row.score_version as string | null;
  if (!version) return null;
  const engineScore =
    row.engine_score != null
      ? Number(row.engine_score)
      : row.score != null
        ? Number(row.score)
        : null;
  const hasDiscount = row.discount_pct != null;
  return {
    listing_id: String(row.listing_id ?? row.id ?? ""),
    score: engineScore,
    score_adjusted: engineScore,
    score_for_ranking: engineScore,
    discount_mid_pct: hasDiscount ? Number(row.discount_pct) : null,
    discount_conservative_pct: hasDiscount ? Number(row.discount_pct) : null,
    discount_verified: Boolean(row.verified),
    valuation_mid: row.valuation_mid != null ? Number(row.valuation_mid) : null,
    valuation_n_comps:
      row.valuation_n_comps != null
        ? Number(row.valuation_n_comps)
        : row.verified
          ? 6
          : 0,
    // canVerifyDiscount exige valuation_confidence != "C" (nunca null) y ≥6 comps del
    // análisis; el escaparate ya pasó el gate G2 (verified + data_confidence A/B), así que
    // una fila verified con muestra suficiente (valuation_n_comps ≥ 6) cumple A.
    valuation_confidence:
      (row.valuation_confidence as string | null | undefined) ?? (row.verified ? "A" : null),
    data_confidence:
      ((row.data_confidence as string | null) ?? null) ?? (row.verified ? "A" : null),
    needs_review: Boolean(row.needs_review),
    rent_basis: null,
    rent_confidence: (row.rent_confidence as string | null) ?? null,
    roi_net_pct: null,
    engine_version: version,
  };
}

/** Misma fila `feed_showcase` → objeto con forma de fila de `listings` para `getListingPublicView`. */
export function showcaseRowToListingRecord(
  row: Record<string, unknown>,
  thumbOverride?: string | null
): Record<string, unknown> {
  const thumb =
    thumbOverride !== undefined
      ? thumbOverride
      : ((row.thumbnail_url as string | null | undefined) ?? null);
  return {
    id: String(row.listing_id ?? row.id ?? ""),
    price: row.price,
    sqm: row.sqm ?? null,
    title: row.title ?? null,
    city: row.city ?? null,
    postal_code: row.postal_code ?? null,
    property_kind: row.property_kind ?? null,
    source_portal: row.source_portal ?? null,
    source_url: row.source_url ?? null,
    scraped_at: row.scraped_at ?? null,
    thumbnail_url: thumb,
    bedrooms: row.bedrooms ?? null,
    bathrooms: row.bathrooms ?? null,
    price_drop_pct: row.price_drop_pct ?? null,
    price_previous: row.price_previous ?? null,
    opportunity_score: row.score ?? row.engine_score ?? null,
    opportunity_discount_pct: row.discount_pct ?? null,
    opportunity_valuation_mid: row.valuation_mid ?? null,
    opportunity_engine_version: row.score_version ?? null,
    opportunity_discount_verified: row.verified ?? false,
    opportunity_needs_review: row.needs_review ?? false,
    // El escaparate solo incluye filas con data_confidence A/B (ver showcaseVerifiedGate);
    // sin el nivel, applyPublicFeedDisplayPolicy degrada a score 69.
    opportunity_data_confidence: row.data_confidence ?? (row.verified ? "A" : null),
    // Nota: canVerifyDiscount usa el número de comparables del ANÁLISIS v2, no del rent.
    // El nº REAL de la fila se conserva: con 6 fijo, resolveUnifiedRentAndGrossRoi dejaba
    // pasar rentas SIN base fiable (rent_confidence null) que la tarjeta del escaparate
    // publica tal cual → la ficha mostraba renta y el feed null (G12 DIFF).
    comparables_count: row.verified ? 6 : 0,
    listing_investment: {
      rent_est: row.rent_est ?? null,
      roi_gross: row.roi_gross ?? null,
      rent_confidence: row.rent_confidence ?? null,
      comparables_count: Number(row.comparables_count ?? 0),
    },
  };
}

/** ROI "real" (no sintético): el tope heurístico 7,8 % exacto se considera sin dato. */
export function isSyntheticRoi780(roi: number | null | undefined): boolean {
  return roi != null && Math.abs(Number(roi) - 7.8) < 0.05;
}

/** ROI real exacto o null: rechaza el tope heurístico 7,8 % sin comparables reales. */
export function realRoiOrNull(
  price: number,
  rentEst: number | null | undefined,
  roiGross: number | null | undefined,
  comparablesCount: number | null | undefined
): number | null {
  const p = Number(price);
  const rent = rentEst != null ? Number(rentEst) : null;
  if (Number.isFinite(p) && p > 0 && rent != null && rent > 0) {
    const roi = Math.round(((rent * 12) / p) * 10000) / 100;
    if (isSyntheticRoi780(roi) && (comparablesCount ?? 0) < 3) return null;
    return roi;
  }
  if (roiGross != null && Number.isFinite(Number(roiGross))) {
    const r = Number(roiGross);
    if (isSyntheticRoi780(r) && (comparablesCount ?? 0) < 3) return null;
    return r;
  }
  return null;
}

/** Renta mostrable con rango; null si está fuera. */
export function realRentOrNull(price: number, rentEst: number | null | undefined): number | null {
  const rent = rentEst != null ? Math.round(Number(rentEst)) : null;
  if (rent == null || !Number.isFinite(rent) || rent < RENT_MIN || rent > RENT_MAX) return null;
  const resolved = resolveRentEstMonthly(price, rent);
  if (resolved != null) return resolved;
  return rent > 0 ? rent : null;
}

export const SHOWCASE_DATA_POLICY = {
  maxCityShare: 0.15,
  maxPortalShare: 0.6,
  maxRows: 800,
} as const;

/** Diferencia de ranking: al menos `minDistinct` scores distintos en las primeras `window` filas. */
export function hasScoreVariety(scores: (number | null)[], minDistinct = 10, window = 100): boolean {
  const slice = scores.slice(0, window).map((s) => s ?? -1);
  return new Set(slice).size >= minDistinct;
}

export function showcaseVerifiedGate(row: Record<string, unknown>): boolean {
  const version = String(row.score_version ?? "");
  const conf = String(row.data_confidence ?? "").toUpperCase();
  const score =
    row.score != null
      ? Number(row.score)
      : row.engine_score != null
        ? Number(row.engine_score)
        : null;
  return (
    Boolean(row.verified) &&
    version === ACTIVE_ENGINE_VERSION &&
    (conf === "A" || conf === "B") &&
    !row.needs_review &&
    score != null &&
    score >= 60
  );
}
