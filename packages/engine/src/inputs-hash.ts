import { createHash } from "node:crypto";
import type { AnalysisContext, ListingInput } from "./types.js";

export function hashListingInputs(listing: ListingInput, ctx: AnalysisContext): string {
  const payload = JSON.stringify({
    id: listing.id,
    price: listing.price,
    sqmListing: listing.sqmListing,
    sqmCatastro: listing.sqmCatastro,
    postalCode: listing.postalCode,
    propertyKind: listing.propertyKind,
    itpPct: ctx.itpPct,
    nSale: ctx.saleComps?.length ?? 0,
    nRent: ctx.rentComps?.length ?? 0,
    notaryOps: ctx.notary?.operationsCount ?? null,
  });
  return createHash("sha256").update(payload).digest("hex").slice(0, 24);
}