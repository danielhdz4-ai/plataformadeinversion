/**
 * Única salida de métricas publicables (BLOQUE 2).
 * Tarjetas, ficha, QuickView y APIs deben usar esto — no columnas legacy sueltas ni recomputes paralelos.
 */
import { getListingPublicViewForFicha } from "@/lib/listing/get-listing-public-view";
import type { ListingAnalysisRow } from "@/lib/engine-v2/load-analysis-map";

export type ListingMetrics = {
  price: number;
  valuationLow: number | null;
  valuationMid: number | null;
  valuationHigh: number | null;
  discountPct: number | null;
  score: number | null;
  rentMonthly: number | null;
  roiGrossPct: number | null;
  rentConfidence: string | null;
  discountVerified: boolean;
  engineV2: boolean;
};

export type ResolveListingMetricsInput = {
  listing: Record<string, unknown>;
  analysis?: ListingAnalysisRow | null;
};

/** Métricas para UI/API a partir de la misma ruta que la ficha. */
export function resolveListingMetrics(input: ResolveListingMetricsInput): ListingMetrics | null {
  const built = getListingPublicViewForFicha(input.listing, input.analysis ?? undefined);
  if (!built) return null;
  const { view, summary, fichaOpportunity } = built;
  const opp = fichaOpportunity;
  const price = Number(input.listing.price);
  if (!Number.isFinite(price)) return null;

  return {
    price,
    valuationLow: opp.valuationLow ?? null,
    valuationMid: opp.valuationMid ?? null,
    valuationHigh: opp.valuationHigh ?? null,
    discountPct: view.discountPct ?? opp.discountPct ?? null,
    score: view.score ?? opp.opportunityScore ?? null,
    rentMonthly: view.rentEst ?? summary.roi.rentEstMonthly ?? null,
    roiGrossPct: view.roi ?? summary.roi.grossRoiPct ?? null,
    rentConfidence: summary.roi.rentConfidence ?? view.card.rentConfidence ?? null,
    discountVerified: Boolean(view.discountVerified ?? opp.discountVerified),
    engineV2: Boolean(opp.engineV2),
  };
}