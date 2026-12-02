import type { ListingInput } from "./types.js";

export const SQM_MISMATCH_FLAG_PCT = 20;

export type ResolveSqmResult = {
  sqm: number | null;
  source: "listing" | "catastro" | null;
  mismatchPct: number | null;
  flags: string[];
  confidencePenalty: boolean;
};

/**
 * v2: el anuncio manda; Catastro solo valida (no sustituye salvo sin m² en anuncio).
 * Si |listing−catastro|/listing > 20 % → flag sqm_mismatch (corrige E10).
 */
export function resolveSqm(input: Pick<ListingInput, "sqmListing" | "sqmCatastro">): ResolveSqmResult {
  const listing = normalizeSqm(input.sqmListing);
  const catastro = normalizeSqm(input.sqmCatastro);
  const flags: string[] = [];

  if (listing == null && catastro == null) {
    return { sqm: null, source: null, mismatchPct: null, flags: ["sqm_missing"], confidencePenalty: true };
  }
  if (listing == null) {
    return { sqm: catastro, source: "catastro", mismatchPct: null, flags, confidencePenalty: false };
  }
  if (catastro == null) {
    return { sqm: listing, source: "listing", mismatchPct: null, flags, confidencePenalty: false };
  }

  const mismatchPct = ((listing - catastro) / listing) * 100;
  if (Math.abs(mismatchPct) > SQM_MISMATCH_FLAG_PCT) {
    flags.push("sqm_mismatch");
    return {
      sqm: listing,
      source: "listing",
      mismatchPct,
      flags,
      confidencePenalty: true,
    };
  }
  return { sqm: listing, source: "listing", mismatchPct, flags, confidencePenalty: false };
}

function normalizeSqm(v: number | null | undefined): number | null {
  if (v == null || !Number.isFinite(v) || v <= 8 || v >= 2500) return null;
  return Math.round(v * 10) / 10;
}