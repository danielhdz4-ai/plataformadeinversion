/**
 * Ejecuta analyzeListing en lote (import dinámico del paquete compilado).
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");

const raw = readFileSync(0, "utf8");
const inputs = JSON.parse(raw);

const engineEntry = pathToFileURL(join(root, "packages/engine/dist/index.js")).href;
const { analyzeListing, ENGINE_VERSION, cohortKey, percentileWithinCohort } = await import(engineEntry);

const analyzed = inputs.map((l) => {
  const analysis = analyzeListing(
    {
      id: l.id,
      price: l.price,
      sqmListing: l.sqmListing,
      sqmCatastro: l.sqmCatastro,
      postalCode: l.postalCode,
      ccaa: l.ccaa,
      city: l.city,
      propertyKind: l.propertyKind,
      title: l.title,
      yearBuilt: l.yearBuilt,
      scrapedAt: l.scrapedAt,
    },
    {
      itpPct: l.itpPct ?? 10,
      saleComps: l.saleComps ?? [],
      rentComps: l.rentComps ?? [],
      cpRentM2: l.cpRentM2 ?? null,
      cpSaleM2: l.cpSaleM2 ?? null,
      notary: l.notary ?? null,
    }
  );
  return {
    meta: { ccaa: l.ccaa, propertyKind: l.propertyKind },
    listing_id: l.id,
    engine_version: ENGINE_VERSION,
    inputs_hash: analysis.inputsHash,
    computed_at: new Date().toISOString(),
    valuation_low: analysis.valuation.valuationLow,
    valuation_mid: analysis.valuation.valuationMid,
    valuation_high: analysis.valuation.valuationHigh,
    valuation_method: analysis.valuation.valuationMethod,
    valuation_n_comps: analysis.valuation.valuationNComps,
    valuation_dispersion: analysis.valuation.valuationDispersion,
    valuation_confidence: analysis.valuation.valuationConfidence,
    discount_mid_pct: analysis.valuation.discountMidPct,
    discount_conservative_pct: analysis.valuation.discountConservativePct,
    discount_verified: analysis.valuation.discountVerified,
    rent_low: analysis.rent.rentLow,
    rent_mid: analysis.rent.rentMid,
    rent_high: analysis.rent.rentHigh,
    rent_basis: analysis.rent.rentBasis,
    rent_n_comps: analysis.rent.rentNComps,
    rent_confidence: analysis.rent.rentConfidence,
    reno_scope: analysis.renovation.renoScope,
    reno_low: analysis.renovation.renoLow,
    reno_mid: analysis.renovation.renoMid,
    reno_high: analysis.renovation.renoHigh,
    reno_basis: analysis.renovation.renoBasis,
    reno_confidence: analysis.renovation.renoConfidence,
    total_cost: analysis.deal.totalCost,
    roi_gross_pct: analysis.deal.roiGrossPct,
    roi_net_pct: analysis.deal.roiNetPct,
    roi_gross_low: analysis.deal.roiGrossLow,
    roi_gross_high: analysis.deal.roiGrossHigh,
    roi_net_low: analysis.deal.roiNetLow,
    roi_net_high: analysis.deal.roiNetHigh,
    cash_on_cash_pct: analysis.deal.cashOnCashPct,
    score: analysis.score.score,
    score_adjusted: analysis.score.scoreAdjusted,
    score_for_ranking: analysis.score.scoreForRanking,
    score_breakdown: analysis.score.breakdown,
    data_confidence: analysis.score.dataConfidence,
    flags: analysis.score.flags,
    needs_review: analysis.score.needsReview,
  };
});

const cohorts = new Map();
for (const row of analyzed) {
  const key = cohortKey(row.meta.ccaa, row.meta.propertyKind);
  if (!cohorts.has(key)) cohorts.set(key, []);
  cohorts.get(key).push(row);
}
for (const group of cohorts.values()) {
  const scores = group.map((r) => r.score_for_ranking);
  for (const row of group) {
    row.score_for_ranking = percentileWithinCohort(row.score_for_ranking, scores);
  }
}

const rows = analyzed.map(({ meta: _m, ...row }) => row);

console.log(JSON.stringify(rows));