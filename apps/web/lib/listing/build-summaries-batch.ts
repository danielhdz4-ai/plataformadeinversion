import { buildListingSummary } from "@/lib/listing/build-summary";
import { resolveListingSqm } from "@/lib/listing/resolve-sqm";
import { notaryRowForListingValuation } from "@/lib/listing/notary-valuation-scope";
import { fetchOfficialMarketForPostals } from "@/lib/listing/official-market-query";
import { fetchSerpaviForListings } from "@/lib/listing/serpavi-query";
import { fetchItpPctForCcaa } from "@/lib/listing/tax-itp";
import type { ListingSummary } from "@/lib/listing/summary-types";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  applyCanonicalOpportunityToSummary,
  shouldApplyPublishedOpportunityPolicy,
} from "@/lib/engine-v2/canonical-opportunity";
import { loadAnalysisByListingIds } from "@/lib/engine-v2/load-analysis-map";
import {
  loadPublishedOpportunityFieldsByIds,
  mergePublishedOpportunityFields,
} from "@/lib/engine-v2/load-published-listing-opportunity";
import { listingRowForFeedFromDb } from "@/lib/opportunities/listing-row-to-feed-card";

export type ListingRowForSummary = {
  id: string;
  price: number;
  sqm: number | null;
  title: string | null;
  bedrooms: number | null;
  postal_code: string | null;
  city: string | null;
  ccaa: string | null;
  property_kind?: string | null;
  source_portal?: string | null;
  source_url?: string | null;
  scraped_at?: string | null;
  opportunity_score?: number | null;
  opportunity_discount_pct?: number | null;
  opportunity_valuation_mid?: number | null;
  opportunity_computed_at?: string | null;
  is_opportunity?: boolean | null;
  opportunity_engine_version?: string | null;
  opportunity_discount_verified?: boolean | null;
  opportunity_needs_review?: boolean | null;
  opportunity_data_confidence?: string | null;
  listing_investment?: {
    rent_est: number | null;
    roi_gross: number | null;
    rent_confidence: string | null;
    comparables_count: number;
  } | null;
};

export async function buildSummariesBatch(
  supabase: SupabaseClient,
  rows: ListingRowForSummary[]
): Promise<Record<string, ListingSummary>> {
  const publishedById = await loadPublishedOpportunityFieldsByIds(rows.map((r) => r.id));
  const mergedRows = rows.map((row) =>
    mergePublishedOpportunityFields(row, publishedById.get(row.id))
  );

  const postals = [...new Set(mergedRows.map((l) => l.postal_code).filter(Boolean))] as string[];
  const notaryByPostal = new Map<string, Record<string, unknown>>();

  if (postals.length > 0) {
    const { data: notaryRows } = await supabase
      .from("notary_stats")
      .select("*")
      .in("postal_code", postals);
    for (const n of notaryRows ?? []) {
      const pc = n.postal_code as string;
      if (!notaryByPostal.has(pc)) notaryByPostal.set(pc, n);
    }
  }

  function notaryForListing(postal: string | null | undefined) {
    return notaryRowForListingValuation(postal, notaryByPostal);
  }

  const officialByPostal = await fetchOfficialMarketForPostals(
    supabase,
    mergedRows.map((l) => l.postal_code)
  );

  const serpaviById = await fetchSerpaviForListings(
    supabase,
    mergedRows.map((r) => ({ id: r.id, city: r.city, postal_code: r.postal_code }))
  );

  const summaries: Record<string, ListingSummary> = {};
  const ccaaItp = new Map<string, number>();

  for (const row of mergedRows) {
    const inv = row.listing_investment;
    const ccaa = row.ccaa;
    let itpPct = ccaaItp.get(ccaa ?? "");
    if (itpPct == null) {
      itpPct = await fetchItpPctForCcaa(supabase, ccaa);
      if (ccaa) ccaaItp.set(ccaa, itpPct);
    }

    summaries[row.id] = buildListingSummary(
      {
        id: row.id,
        price: Number(row.price),
        sqm: resolveListingSqm(row.sqm, row.title),
        postal_code: row.postal_code,
        ccaa: row.ccaa,
        property_kind: row.property_kind,
        source_portal: row.source_portal,
        title: row.title,
        source_url: row.source_url,
        scraped_at: row.scraped_at,
        opportunity_score: row.opportunity_score,
        opportunity_discount_pct: row.opportunity_discount_pct,
        opportunity_valuation_mid: row.opportunity_valuation_mid,
        opportunity_computed_at: row.opportunity_computed_at,
        is_opportunity: row.is_opportunity,
        opportunity_engine_version: row.opportunity_engine_version,
        opportunity_discount_verified: row.opportunity_discount_verified,
        opportunity_needs_review: row.opportunity_needs_review,
        opportunity_data_confidence: row.opportunity_data_confidence,
        listing_investment: inv
          ? {
              rent_est: inv.rent_est,
              roi_gross: inv.roi_gross,
              rent_confidence: inv.rent_confidence,
              comparables_count: inv.comparables_count ?? 0,
            }
          : null,
      },
      [],
      notaryForListing(row.postal_code),
      row.postal_code ? officialByPostal.get(row.postal_code) ?? [] : [],
      itpPct,
      null,
      null,
      serpaviById.get(row.id) ?? null
    );
  }

  const policyRows = mergedRows.filter((row) =>
    shouldApplyPublishedOpportunityPolicy(
      listingRowForFeedFromDb({
        id: row.id,
        price: Number(row.price),
        sqm: row.sqm,
        title: row.title,
        opportunity_engine_version: row.opportunity_engine_version,
        opportunity_data_confidence: row.opportunity_data_confidence,
        opportunity_score: row.opportunity_score,
        opportunity_discount_pct: row.opportunity_discount_pct,
        listing_investment: row.listing_investment,
      } as Record<string, unknown>)
    )
  );
  if (policyRows.length > 0) {
    const map = await loadAnalysisByListingIds(policyRows.map((r) => r.id));
    for (const row of policyRows) {
      const feedRow = listingRowForFeedFromDb({
        id: row.id,
        price: Number(row.price),
        sqm: row.sqm,
        title: row.title,
        city: row.city,
        postal_code: row.postal_code,
        property_kind: row.property_kind,
        source_portal: row.source_portal,
        source_url: row.source_url,
        scraped_at: row.scraped_at,
        opportunity_score: row.opportunity_score,
        opportunity_discount_pct: row.opportunity_discount_pct,
        opportunity_valuation_mid: row.opportunity_valuation_mid,
        opportunity_computed_at: row.opportunity_computed_at,
        opportunity_engine_version: row.opportunity_engine_version,
        opportunity_discount_verified: row.opportunity_discount_verified,
        opportunity_needs_review: row.opportunity_needs_review,
        opportunity_data_confidence: row.opportunity_data_confidence,
        listing_investment: row.listing_investment,
      } as Record<string, unknown>);
      summaries[row.id] = applyCanonicalOpportunityToSummary(
        summaries[row.id]!,
        feedRow,
        map.get(row.id)
      );
    }
  }

  return summaries;
}
