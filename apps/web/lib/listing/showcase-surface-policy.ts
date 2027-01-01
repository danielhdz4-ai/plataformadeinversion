import { isResidentialPropertyKind } from "@/lib/listing/residential-kind";
import { listingSeenWithinShowcaseWindow } from "@/lib/listing/showcase-freshness";
import { isShowcaseRowAllowed } from "@/lib/listing/showcase-exclusions";
import {
  isSyntheticRoi780,
  realRoiOrNull,
  showcaseVerifiedGate,
} from "@/lib/listing/showcase-parity";
import { hasTrustworthyRentBasis } from "@/lib/listing/trustworthy-rent";
import type { FeedShowcaseRow } from "@/lib/opportunities/feed-showcase-row";

/** Máximo ROI bruto publicable; por encima se excluye (nunca recortar al tope). */
export const SHOWCASE_DISPLAY_ROI_GROSS_MAX = 7.8;

const ROI_ABOVE_MAX_EPS = 0.001;

/** ROI mostrable desde fila de vitrina; null si artefacto 7,8 % o > tope. */
export function displayRoiFromShowcaseRow(row: FeedShowcaseRow): number | null {
  const roi = realRoiOrNull(
    Number(row.price),
    row.rent_est,
    row.roi_gross,
    row.comparables_count
  );
  if (roi == null || !Number.isFinite(roi) || roi <= 0) return null;
  if (roi > SHOWCASE_DISPLAY_ROI_GROSS_MAX + ROI_ABOVE_MAX_EPS) return null;
  if (isSyntheticRoi780(roi)) return null;
  return roi;
}

const SHOWCASE_MIN_DISPLAY_DISCOUNT = 4;

/** Descuento implícito frente a la valoración mostrada (única fuente para UI pública). */
export function impliedDiscountFromValuation(price: number, valuationMid: number): number | null {
  if (!Number.isFinite(price) || !Number.isFinite(valuationMid) || valuationMid <= 0) return null;
  const implied = ((valuationMid - price) / valuationMid) * 100;
  if (!Number.isFinite(implied) || implied <= 0) return null;
  return Math.round(implied * 10) / 10;
}

/**
 * Descuento mostrable único: si hay valoración de referencia, prima el % implícito
 * `(valoración − precio) / valoración` frente al `discount_pct` conservador en BD.
 */
export function displayDiscountFromValuationMid(
  price: number,
  valuationMid: number | null | undefined,
  storedDiscountPct?: number | null
): number | null {
  if (valuationMid != null) {
    const implied = impliedDiscountFromValuation(price, valuationMid);
    if (implied != null) return implied;
  }
  return storedDiscountPct ?? null;
}

export function displayDiscountFromShowcaseRow(row: FeedShowcaseRow): number | null {
  const price = Number(row.price);
  const val = row.valuation_mid != null ? Number(row.valuation_mid) : null;
  if (val == null || val <= 0) return null;
  return impliedDiscountFromValuation(price, val);
}

export function discountCoherentWithValuation(
  price: number,
  valuationMid: number,
  discountPct: number,
  tolerancePts = 0.1
): boolean {
  if (!Number.isFinite(price) || !Number.isFinite(valuationMid) || valuationMid <= 0) return false;
  if (!Number.isFinite(discountPct)) return false;
  const implied = impliedDiscountFromValuation(price, valuationMid);
  if (implied == null) return false;
  return Math.abs(implied - discountPct) <= tolerancePts;
}

export type ShowcaseSurfaceOpts = {
  requireResidential?: boolean;
  freshWindow?: boolean;
};

/** Política única para hero, chollos, landings e Inicio (solo feed_showcase verificado). */
export function passesShowcaseSurfacePolicy(
  row: FeedShowcaseRow,
  opts: ShowcaseSurfaceOpts = {}
): boolean {
  const requireResidential = opts.requireResidential !== false;
  const freshWindow = opts.freshWindow !== false;

  if (requireResidential && !isResidentialPropertyKind(row.property_kind)) return false;
  if (freshWindow && !listingSeenWithinShowcaseWindow(row.scraped_at)) return false;
  if (!isShowcaseRowAllowed(row)) return false;
  if (!showcaseVerifiedGate(row)) return false;

  const rentConf = String(row.rent_confidence ?? "").toLowerCase();
  if (rentConf === "low") return false;

  const price = Number(row.price);
  const roi = displayRoiFromShowcaseRow(row);
  if (roi == null) return false;

  if (
    !hasTrustworthyRentBasis({
      price,
      rentEst: row.rent_est,
      roiGross: row.roi_gross,
      rentConfidence: row.rent_confidence,
      comparablesCount: row.comparables_count,
    })
  ) {
    return false;
  }

  const displayDiscount = displayDiscountFromShowcaseRow(row);
  if (displayDiscount == null || displayDiscount < SHOWCASE_MIN_DISPLAY_DISCOUNT) return false;
  const storedDiscount = row.discount_pct != null ? Number(row.discount_pct) : null;
  // Conservador en BD puede ser menor; nunca publicar un % por encima del implícito con la valoración.
  if (storedDiscount != null && storedDiscount > displayDiscount + 1.5) return false;

  if (!(row.thumbnail_url ?? "").trim()) return false;

  return true;
}