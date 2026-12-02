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
  const dataConfidence = pickDataConfidence(valuation, rent, sqm.flags);
  const score = scoreListing({
    listing,
    valuation,
    rent,
    deal,
    flags: sqm.flags,
    dataConfidence,
  });

  return {
    engineVersion: ENGINE_VERSION,
    inputsHash: hashListingInputs(listing, { ...ctx, itpPct }),
    valuation,
    rent,
    renovation,
    deal,
    score,
    sqmResolved: sqm.sqm,
    sqmSource: sqm.source,
    sqmMismatchPct: sqm.mismatchPct,
  };
}