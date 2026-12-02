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

const WEIGHTS = {
  value: 0.35,
  rent: 0.3,
  liquidity: 0.15,
  risk: 0.1,
  freshness: 0.05,
  capex: 0.05,
} as const;

function shrinkScore(raw: number, conf: DataConfidence): number {
  const prior = 45;
  const w = conf === "A" ? 1 : conf === "B" ? 0.75 : 0.45;
  return Math.round(prior * (1 - w) + raw * w);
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

  const disc = valuation.discountConservativePct ?? valuation.discountMidPct ?? 0;
  const valueRaw = clamp(disc, -10, 35);
  parts.push({
    id: "value",
    label: "Descuento conservador",
    weight: WEIGHTS.value,
    raw: valueRaw,
    contribution: valueRaw * WEIGHTS.value,
  });

  const rentRaw = deal.roiNetPct != null ? clamp(deal.roiNetPct, 0, 12) * 8 : 0;
  parts.push({
    id: "rent",
    label: "Rentabilidad neta",
    weight: WEIGHTS.rent,
    raw: rentRaw,
    contribution: rentRaw * WEIGHTS.rent,
  });

  const riskRaw = flags.length ? Math.max(0, 40 - flags.length * 12) : 60;
  parts.push({
    id: "risk",
    label: "Riesgo / calidad dato",
    weight: WEIGHTS.risk,
    raw: riskRaw,
    contribution: riskRaw * WEIGHTS.risk,
  });

  const ops = ctx?.notary?.operationsCount ?? 0;
  const liquidityRaw = clamp(ops / 2, 0, 50);
  parts.push({
    id: "liquidity",
    label: "Liquidez zona",
    weight: WEIGHTS.liquidity,
    raw: liquidityRaw,
    contribution: liquidityRaw * WEIGHTS.liquidity,
  });

  const age = ctx?.listingAgeDays;
  const freshnessRaw = age == null ? 20 : age <= 14 ? 50 : age <= 45 ? 35 : age <= 90 ? 22 : 10;
  parts.push({
    id: "freshness",
    label: "Frescura",
    weight: WEIGHTS.freshness,
    raw: freshnessRaw,
    contribution: freshnessRaw * WEIGHTS.freshness,
  });

  const price = input.listing.price;
  const capexRaw =
    renovation.renoMid != null && price > 0
      ? clamp(45 - (renovation.renoMid / price) * 100, 0, 45)
      : 28;
  parts.push({
    id: "capex",
    label: "Reforma necesaria",
    weight: WEIGHTS.capex,
    raw: capexRaw,
    contribution: capexRaw * WEIGHTS.capex,
  });

  let raw = parts.reduce((a, p) => a + p.contribution, 0);
  raw = clamp(raw, 0, 100);

  const highDiscountUnverified =
    valuation.discountMidPct != null && valuation.discountMidPct > 30 && !valuation.discountVerified;
  const hardRisk = flags.some((f) =>
    ["ocupado", "subasta", "reservado", "nuda_propiedad", "ruina"].includes(f)
  );
  const needsReview =
    hardRisk ||
    flags.includes("sqm_mismatch") ||
    rent.rentBasis === "heuristic" ||
    valuation.valuationConfidence === "C" ||
    rent.yieldImplausible ||
    highDiscountUnverified;

  if (rent.rentBasis === "heuristic" || valuation.valuationConfidence === "C") {
    raw = Math.min(raw, 60);
  }
  if (needsReview) {
    raw = Math.min(raw, 75);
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