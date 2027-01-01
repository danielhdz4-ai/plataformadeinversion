import type { SupabaseClient } from "@supabase/supabase-js";
import { feedShowcaseRowToCard, type FeedShowcaseRow } from "@/lib/opportunities/feed-showcase-row";
import type { OpportunityFeedListingCard } from "@/lib/opportunities/listing-row-to-feed-card";
import { impliedDiscountFromValuation } from "@/lib/listing/showcase-surface-policy";

const SHOWCASE_SELECT =
  "listing_id, verified, score, engine_score, discount_pct, valuation_mid, roi_gross, rent_est, rent_confidence, comparables_count, data_confidence, score_version, needs_review, title, price, sqm, city, postal_code, source_portal, source_url, thumbnail_url, bedrooms, bathrooms, scraped_at, property_kind, price_drop_pct, price_previous, lng, lat, rank";

/** Si el id está en `feed_showcase`, la tarjeta usa los mismos números que la ficha (G12). */
export async function applyShowcaseParityToCards(
  admin: SupabaseClient,
  cards: OpportunityFeedListingCard[]
): Promise<OpportunityFeedListingCard[]> {
  if (!cards.length) return cards;
  const ids = [...new Set(cards.map((c) => c.id))];
  const rowById = new Map<string, FeedShowcaseRow>();
  const chunk = 80;
  for (let i = 0; i < ids.length; i += chunk) {
    const slice = ids.slice(i, i + chunk);
    const { data, error } = await admin
      .from("feed_showcase")
      .select(SHOWCASE_SELECT)
      .in("listing_id", slice);
    if (error) throw error;
    for (const raw of (data ?? []) as FeedShowcaseRow[]) {
      const row = { ...raw, listing_id: String(raw.listing_id ?? "") };
      rowById.set(String(row.listing_id), row);
    }
  }
  if (!rowById.size) return cards;

  return cards.map((card) => {
    const row = rowById.get(card.id);
    if (!row) {
      if (card.valuationMid != null) {
        const implied = impliedDiscountFromValuation(card.price, card.valuationMid);
        if (implied != null && implied !== card.discountPct) {
          return { ...card, discountPct: implied };
        }
      }
      return card;
    }
    const sc = feedShowcaseRowToCard(row, card.price);
    return {
      ...card,
      score: sc.score,
      engineScore: sc.engineScore,
      discountPct: sc.discountPct,
      valuationMid: sc.valuationMid,
      roi: sc.roi,
      rentEst: sc.rentEst,
      rentConfidence: sc.rentConfidence,
      discountVerified: sc.discountVerified,
      needsReview: sc.needsReview,
      dataConfidence: sc.dataConfidence,
      scoreVersion: sc.scoreVersion,
      engineV2: sc.engineV2,
    };
  });
}