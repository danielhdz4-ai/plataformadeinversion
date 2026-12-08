import { grossRoiPct } from "@pi/roi-engine";
import { isResidentialPropertyKind } from "@/lib/listing/residential-kind";
import { resolveListingSqm } from "@/lib/listing/resolve-sqm";
import { resolveRentEstMonthly } from "@/lib/listing/rent-est";
import { hasTrustworthyRentBasis, isSyntheticYieldRoi } from "@/lib/listing/trustworthy-rent";

const MIN_PRICE_PER_SQM = 700;

export type ListableInput = {
  price: number;
  sqm: number | null;
  title?: string | null;
  propertyKind?: string | null;
  rentEst: number | null;
  roiGross?: number | null;
  rentConfidence?: string | null;
  comparablesCount?: number | null;
  opportunityScore: number | null;
  opportunityValuationMid: number | null;
  opportunityDiscountPct: number | null;
  thumbnailUrl?: string | null;
  sourcePortal?: string | null;
  scrapedAt?: string | null;
  geocodeQuality?: number | null;
  city?: string | null;
};

/** Campos obligatorios para escaparate público (sin "—" ni null en métricas clave). */
export function computeListable(input: ListableInput): {
  isListable: boolean;
  reason: string | null;
} {
  const fails: string[] = [];
  const price = Number(input.price);
  if (!Number.isFinite(price) || price < 28_000) fails.push("price");

  const sqm = resolveListingSqm(input.sqm, input.title ?? null);
  if (sqm == null || sqm < 30) fails.push("sqm");

  if (!isResidentialPropertyKind(input.propertyKind ?? null)) fails.push("kind");

  const rent = resolveRentEstMonthly(price, input.rentEst);
  if (rent == null || rent < 150) fails.push("rent");

  if (
    !hasTrustworthyRentBasis({
      price,
      rentEst: input.rentEst,
      roiGross: input.roiGross,
      rentConfidence: input.rentConfidence,
      comparablesCount: input.comparablesCount,
    })
  ) {
    fails.push("rent_basis");
  }

  if (sqm != null && sqm > 0 && price / sqm < MIN_PRICE_PER_SQM) fails.push("price_m2");

  let roi =
    input.roiGross != null && input.roiGross > 0 && input.roiGross <= 50
      ? input.roiGross
      : null;
  if (roi == null && rent != null && price >= 28_000) {
    const pct = grossRoiPct(price, rent);
    if (pct > 0 && pct <= 50) roi = pct;
  }
  if (roi == null || roi <= 0 || isSyntheticYieldRoi(price, rent, roi)) fails.push("roi");

  if (input.opportunityScore == null || input.opportunityScore <= 0) fails.push("score");

  const val = input.opportunityValuationMid;
  if (val == null || !Number.isFinite(val) || val <= 0) fails.push("valuation");

  const disc = input.opportunityDiscountPct;
  if (disc == null || !Number.isFinite(disc) || disc <= 0 || disc > 60) fails.push("discount");

  const thumb = (input.thumbnailUrl ?? "").trim();
  if (thumb.length < 8) fails.push("photo");

  const portal = (input.sourcePortal ?? "").trim().toLowerCase();
  if (!portal || portal === "demo") fails.push("portal");

  return {
    isListable: fails.length === 0,
    reason: fails.length ? fails.join(",") : null,
  };
}