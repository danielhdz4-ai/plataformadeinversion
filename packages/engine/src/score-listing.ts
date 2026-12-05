import type {
  DataConfidence,
  DealNumbersV2,
  ListingInput,
  RenovationEstimate,
  RentEstimate,
  ScoreResult,
  ValuationResult,
} from "./types.js";
import type { AnalysisContext } from "./types.js";
import { ENGINE_VERSION } from "./types.js";

const MAX_DISCOUNT_PTS = 25;
const MAX_ROI_PTS = 40;
const MAX_FRESHNESS_PTS = 8;
const MAX_LIQUIDITY_PTS = 12;

function shrinkScore(raw: number, conf: DataConfidence): number {
  const prior = 45;
  const w = conf === "A" ? 1 : conf === "B" ? 0.75 : 0.45;
  return Math.round(prior * (1 - w) + raw * w);
}

function rentConfidenceRank(c: RentEstimate["rentConfidence"]): number {
  if (c === "A") return 3;
  if (c === "B") return 2;
  return 0;
}

function defendibleRent(rent: RentEstimate): boolean {
  if (rent.yieldImplausible || rent.rentBasis === "heuristic") return false;
  return rentConfidenceRank(rent.rentConfidence) >= 2;
}

export function scoreListing(input: {
  listing: ListingInput;
  valuation: ValuationResult;
  rent: RentEstimate;
  deal: DealNumbersV2;
  flags: string[];
  dataConfidence: DataConfidence;
  renovation: RenovationEstimate;
  ctx?: { listingAgeDays?: number | null; notary?: AnalysisContext["notary"] };
}): ScoreResult {
  const { valuation, rent, deal, renovation, flags, dataConfidence, ctx } = input;
  const parts: ScoreResult["breakdown"] = [];

  const disc =
    valuation.discountVerified && valuation.discountConservativePct != null
      ? valuation.discountConservativePct
      : valuation.discountVerified
        ? (valuation.discountMidPct ?? 0)
        : 0;
  const discountPts = valuation.discountVerified ? clamp(disc * 0.85, 0, MAX_DISCOUNT_PTS) : 0;
  parts.push({
    id: "value",
    label: valuation.discountVerified ? "Descuento verificado" : "Descuento (no verificado)",
    weight: MAX_DISCOUNT_PTS / 100,
    raw: discountPts,
    contribution: discountPts,
  });

  const roiNet = deal.roiNetPct;
  let roiPts = 0;
  if (roiNet != null && roiNet > 0 && defendibleRent(rent)) {
    roiPts = clamp(roiNet * 5.5, 0, MAX_ROI_PTS);
  }
  parts.push({
    id: "rent",
    label: "Rentabilidad neta",
    weight: MAX_ROI_PTS / 100,
    raw: roiPts,
    contribution: roiPts,
  });

  const hardRisk = flags.some((f) =>
    ["ocupado", "subasta", "reservado", "nuda_propiedad", "ruina"].includes(f)
  );
  const riskPts = flags.length ? Math.max(0, 18 - flags.length * 6) : 18;
  parts.push({
    id: "risk",
    label: "Riesgo / calidad dato",
    weight: 0.18,
    raw: riskPts,
    contribution: riskPts * 0.35,
  });

  const ops = ctx?.notary?.operationsCount ?? 0;
  const liquidityPts = clamp(ops / 4, 0, MAX_LIQUIDITY_PTS);
  parts.push({
    id: "liquidity",
    label: "Liquidez zona",
    weight: MAX_LIQUIDITY_PTS / 100,
    raw: liquidityPts,
    contribution: liquidityPts,
  });

  const age = ctx?.listingAgeDays;
  const freshnessPts =
    age == null ? 3 : age <= 14 ? MAX_FRESHNESS_PTS : age <= 45 ? 5 : age <= 90 ? 2 : 0;
  parts.push({
    id: "freshness",
    label: "Frescura",
    weight: MAX_FRESHNESS_PTS / 100,
    raw: freshnessPts,
    contribution: freshnessPts,
  });

  const price = input.listing.price;
  const capexPts =
    renovation.renoMid != null && price > 0
      ? clamp(10 - (renovation.renoMid / price) * 30, 0, 10)
      : 6;
  parts.push({
    id: "capex",
    label: "Reforma necesaria",
    weight: 0.1,
    raw: capexPts,
    contribution: capexPts * 0.5,
  });

  let raw = parts.reduce((a, p) => a + p.contribution, 0);
  raw = clamp(raw, 0, 100);

  const highDiscountUnverified =
    valuation.discountMidPct != null && valuation.discountMidPct > 30 && !valuation.discountVerified;
  const needsReview =
    hardRisk ||
    flags.includes("sqm_mismatch") ||
    !defendibleRent(rent) ||
    valuation.valuationConfidence === "C" ||
    rent.yieldImplausible ||
    highDiscountUnverified;

  const noDefendibleRoi = roiNet == null || roiNet <= 0 || !defendibleRent(rent);
  if (noDefendibleRoi) {
    raw = Math.min(raw, 60);
  }
  if (needsReview) {
    raw = Math.min(raw, 75);
  }
  if (valuation.valuationConfidence === "C" || dataConfidence === "C") {
    raw = Math.min(raw, 55);
  }

  const eliteOk =
    !needsReview &&
    !hardRisk &&
    valuation.discountVerified &&
    roiNet != null &&
    roiNet >= 5 &&
    defendibleRent(rent);
  if (raw >= 85 && !eliteOk) {
    raw = Math.min(raw, 84);
  }

  const scoreAdjusted = shrinkScore(raw, dataConfidence);
  const topReasons = [
    valuation.discountVerified ? "Descuento verificado vs valuation_low" : null,
    deal.roiNetPct != null ? `ROI neto ${deal.roiNetPct.toFixed(1)} %` : null,
    needsReview ? "Revisión recomendada (datos débiles)" : null,
  ].filter(Boolean) as string[];

  return {
    score: Math.round(raw),
    scoreAdjusted,
    scoreForRanking: scoreAdjusted,
    dataConfidence,
    breakdown: parts,
    topReasons: topReasons.slice(0, 3),
    flags,
    needsReview,
    engineVersion: ENGINE_VERSION,
  };
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export function pickDataConfidence(v: ValuationResult, r: RentEstimate, flags: string[]): DataConfidence {
  if (flags.includes("sqm_mismatch") || v.valuationConfidence === "C" || r.rentConfidence === "C") return "C";
  if (v.valuationConfidence === "A" && r.rentConfidence === "A") return "A";
  if (v.valuationConfidence === "A" || r.rentConfidence === "A") return "B";
  return "B";
}