import { computeDeal } from "./compute-deal.js";
import { estimateRent } from "./estimate-rent.js";
import { estimateRenovation } from "./estimate-renovation.js";
import { hashListingInputs } from "./inputs-hash.js";
import { resolveItpPct } from "./resolve-itp.js";
import { resolveSqm } from "./resolve-sqm.js";
import { pickDataConfidence, scoreListing } from "./score-listing.js";
import type { AnalysisContext, ListingAnalysis, ListingInput } from "./types.js";
import { ENGINE_VERSION } from "./types.js";
import { valuate } from "./valuate.js";
import { flagsFromListingText } from "./listing-flags.js";
import { calibrateRankingScore } from "./cohort-calibrate.js";

/** Motor orquestador v2 — determinista, sin I/O. */
export function analyzeListing(
  listing: ListingInput,
  ctx: AnalysisContext
): ListingAnalysis {
  const itpPct = resolveItpPct(listing.ccaa, ctx.itpPct);
  const sqm = resolveSqm(listing);
  const valuation = valuate(listing, ctx);
  const rent = estimateRent(listing, ctx);
  const renovation = estimateRenovation(listing);
  const deal = computeDeal(listing, valuation, rent, renovation, itpPct);
  const textFlags = flagsFromListingText(listing.title, listing.description);
  const allFlags = [...new Set([...sqm.flags, ...textFlags])];
  const dataConfidence = pickDataConfidence(valuation, rent, allFlags);
  const listingAgeDays = listing.scrapedAt ? daysSinceIso(listing.scrapedAt) : null;
  const score = scoreListing({
    listing,
    valuation,
    rent,
    deal,
    renovation,
    flags: allFlags,
    dataConfidence,
    ctx: { listingAgeDays, notary: ctx.notary },
  });
  const scoreForRanking = calibrateRankingScore(score.scoreAdjusted, score.needsReview);

  return {
    engineVersion: ENGINE_VERSION,
    inputsHash: hashListingInputs(listing, { ...ctx, itpPct }),
    valuation,
    rent,
    renovation,
    deal,
    score: { ...score, scoreForRanking },
    sqmResolved: sqm.sqm,
    sqmSource: sqm.source,
    sqmMismatchPct: sqm.mismatchPct,
  };
}

function daysSinceIso(iso: string): number {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return 999;
  return Math.max(0, Math.floor((Date.now() - t) / 86_400_000));
}