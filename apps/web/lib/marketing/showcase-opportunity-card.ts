import type { OpportunityCardData } from "@/components/ui/OpportunityCard";
import { computeDealNumbers } from "@/lib/listing/deal-numbers";
import { explainOpportunityScore } from "@/lib/listing/opportunity-score-breakdown";
import { itpPctFromPostalCode } from "@/lib/marketing/resolve-listing-itp-pct";
import { displayRoiFromShowcaseRow, passesShowcaseSurfacePolicy } from "@/lib/listing/showcase-surface-policy";
import {
  feedShowcaseRowToCard,
  type FeedShowcaseRow,
} from "@/lib/opportunities/feed-showcase-row";

function daysSince(iso: string | null): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? Math.max(0, Math.floor((Date.now() - t) / 86_400_000)) : null;
}

export type MarketingYieldOpts = {
  postalCode?: string | null;
  taxPct?: number | null;
};

/** ROI neto en marketing (home, landings, SEO): coste con ITP de la comunidad del CP. */
export function netYieldPctForMarketing(
  price: number,
  rentMonthly: number | null,
  opts: MarketingYieldOpts = {}
): number | null {
  const taxPct =
    opts.taxPct != null && Number.isFinite(opts.taxPct)
      ? opts.taxPct
      : itpPctFromPostalCode(opts.postalCode);
  const deal = computeDealNumbers({ price, rentMonthly, taxPct });
  return deal.netYieldPct != null ? Math.round(deal.netYieldPct * 10) / 10 : null;
}

/** Tarjeta pública desde fila `feed_showcase` (paridad con SEO programático). */
export function opportunityCardFromShowcaseRow(row: FeedShowcaseRow): OpportunityCardData | null {
  if (!passesShowcaseSurfacePolicy(row)) return null;
  const feed = feedShowcaseRowToCard(row);
  const grossRoi = displayRoiFromShowcaseRow(row);
  if (
    !feed.thumbnailUrl ||
    feed.discountPct == null ||
    feed.discountPct <= 0 ||
    grossRoi == null ||
    grossRoi <= 0 ||
    feed.score == null ||
    feed.valuationMid == null ||
    feed.rentEst == null
  ) {
    return null;
  }
  const roiNet = netYieldPctForMarketing(feed.price, feed.rentEst, {
    postalCode: row.postal_code,
  });
  if (roiNet == null || roiNet <= 0) return null;

  const age = daysSince(row.scraped_at);
  const breakdown = explainOpportunityScore({
    discountPct: feed.discountPct,
    grossRoiPct: grossRoi,
    vsCpPct: null,
    scrapedAgeDays: age,
    rentConfidence: row.rent_confidence ?? null,
  });
  return {
    id: feed.id,
    href: `/app/listings/${feed.id}`,
    title: feed.title,
    city: feed.city ?? null,
    photoUrl: feed.thumbnailUrl,
    price: feed.price,
    valuation: feed.valuationMid,
    discountPct: feed.discountPct,
    roiNet,
    score: feed.score,
    sqm: feed.sqm,
    bedrooms: feed.bedrooms,
    bathrooms: feed.bathrooms,
    daysAgo: age,
    sourceUrl: feed.sourceUrl ?? null,
    scoreParts: breakdown?.parts,
  };
}

/** Bruto de vitrina (solo para tests de paridad con `displayRoiFromShowcaseRow`). */
export function grossYieldPctForMarketing(price: number, rentMonthly: number | null): number | null {
  const deal = computeDealNumbers({ price, rentMonthly });
  return deal.grossYieldPct != null ? Math.round(deal.grossYieldPct * 10) / 10 : null;
}
