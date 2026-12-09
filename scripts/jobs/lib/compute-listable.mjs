/**
 * Espejo de apps/web/lib/listing/compute-listable.ts para jobs Node (sin TS).
 */
const BLOCKED_KIND = new Set(["garaje", "trastero", "local", "parking", "oficina", "nave", "terreno"]);

function isResidentialPropertyKind(kind) {
  if (!kind) return true;
  const k = String(kind).toLowerCase().trim();
  if (BLOCKED_KIND.has(k)) return false;
  if (k.includes("garaje") || k.includes("trastero") || k.includes("parking")) return false;
  return true;
}

function resolveListableRent(salePrice, rentEst) {
  const price = Number(salePrice);
  const rent = rentEst != null ? Math.round(Number(rentEst)) : null;
  if (!Number.isFinite(price) || price < 28_000 || rent == null) return null;
  if (rent < 150 || rent > 15_000) return null;
  return rent;
}

function grossRoiPct(price, rentMonthly) {
  return (rentMonthly * 12 * 100) / price;
}

function isRentAtYieldCeiling(salePrice, rentMonthly) {
  const cap = Math.round(Number(salePrice) * 0.0065);
  if (!Number.isFinite(cap) || rentMonthly == null) return false;
  return Math.abs(Math.round(Number(rentMonthly)) - cap) <= 2;
}

function isSyntheticYieldRoi(price, rent, roiGross) {
  if (isRentAtYieldCeiling(price, rent)) return true;
  if (roiGross != null && Math.abs(Number(roiGross) - 7.8) <= 0.15 && isRentAtYieldCeiling(price, rent)) {
    return true;
  }
  return false;
}

export function hasListableRentBasis(input) {
  const price = Number(input.price);
  const rent = resolveListableRent(price, input.rentEst);
  if (rent == null) return false;
  const comps = Number(input.comparablesCount ?? 0);
  const conf = String(input.rentConfidence ?? "").toLowerCase();
  if (comps >= 3) return true;
  if (conf === "high" && comps >= 1) return true;
  if (comps >= 1 && conf !== "" && conf !== "low") return true;
  return false;
}

const MIN_PRICE_PER_SQM = 700;
const ACTIVE_ENGINE_VERSION = "v2-shadow-0.4.2";

export function isG2VerifiedListableTier(row) {
  if (row.opportunityNeedsReview) return false;
  if (!row.opportunityDiscountVerified) return false;
  if (row.opportunityEngineVersion !== ACTIVE_ENGINE_VERSION) return false;
  const conf = String(row.opportunityDataConfidence ?? "").toUpperCase();
  return conf === "A" || conf === "B";
}

export function computeListable(input) {
  const fails = [];
  const price = Number(input.price);
  if (!Number.isFinite(price) || price < 28_000) fails.push("price");

  const sqmRaw = input.sqm != null ? Number(input.sqm) : null;
  const sqm = sqmRaw != null && sqmRaw >= 30 ? sqmRaw : null;
  if (sqm == null) fails.push("sqm");

  if (!isResidentialPropertyKind(input.propertyKind)) fails.push("kind");

  const rent = resolveListableRent(price, input.rentEst);
  if (rent == null) fails.push("rent");
  const g2Verified = isG2VerifiedListableTier(input);
  if (!hasListableRentBasis(input) && !(g2Verified && rent != null)) fails.push("rent_basis");
  if (sqm != null && sqm > 0 && price / sqm < MIN_PRICE_PER_SQM) fails.push("price_m2");

  let roi =
    input.roiGross != null && input.roiGross > 0 && input.roiGross <= 50
      ? Number(input.roiGross)
      : null;
  if (roi == null && rent != null && price >= 28_000) {
    const pct = grossRoiPct(price, rent);
    if (pct > 0 && pct <= 50) roi = pct;
  }
  if (roi == null || roi <= 0) fails.push("roi");

  if (input.opportunityScore == null || input.opportunityScore <= 0) fails.push("score");

  const val = input.opportunityValuationMid;
  if (val == null || !Number.isFinite(Number(val)) || Number(val) <= 0) fails.push("valuation");

  const disc = input.opportunityDiscountPct;
  if (disc == null || !Number.isFinite(Number(disc)) || Number(disc) <= 0 || Number(disc) > 60) {
    fails.push("discount");
  }

  const thumb = String(input.thumbnailUrl ?? "").trim();
  if (thumb.length < 8) fails.push("photo");

  const portal = String(input.sourcePortal ?? "").trim().toLowerCase();
  if (!portal || portal === "demo") fails.push("portal");

  return {
    isListable: fails.length === 0,
    reason: fails.length ? fails.join(",") : null,
    fails,
  };
}

/** Subconjunto G2 para hero / carrusel verificado (no modifica is_listable). */
export function isVerifiedShowcaseTier(row) {
  if (row.opportunity_engine_version !== "v2-shadow-0.4.2") return false;
  if (!row.opportunity_discount_verified) return false;
  const conf = String(row.opportunity_data_confidence ?? "").toUpperCase();
  if (conf !== "A" && conf !== "B") return false;
  if (row.opportunity_needs_review) return false;
  return true;
}