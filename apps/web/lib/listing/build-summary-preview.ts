import { resolveListingGrossRoiPct } from "@/lib/listing/gross-roi";
import { computeOpportunityMetrics } from "@/lib/listing/opportunity-metrics";
import { opportunityStubFromPublishedListingsRow } from "@/lib/engine-v2/canonical-opportunity";
import {
  hasPersistedOpportunityMetrics,
  resolveOpportunityMetricsForUi,
} from "@/lib/listing/resolve-opportunity-metrics";
import { resolveRentEstMonthly } from "@/lib/listing/rent-est";
import { resolveListingSqm } from "@/lib/listing/resolve-sqm";
import { DEFAULT_ITP_PCT } from "@/lib/listing/tax-itp";
import { purchaseClosingCosts } from "@pi/roi-engine";
import type { ListingSummary, RentComparable } from "@/lib/listing/summary-types";

/** Métricas básicas para plan Gratis (sin INE ni notariado; comparables de alquiler sí). */
export function buildListingSummaryPreview(
  row: {
  id: string;
  price: number;
  sqm: number | null;
  title?: string | null;
  property_kind?: string | null;
  postal_code?: string | null;
  source_portal?: string | null;
  source_url?: string | null;
  scraped_at?: string | null;
  opportunity_score?: number | null;
  opportunity_discount_pct?: number | null;
  opportunity_valuation_mid?: number | null;
  opportunity_computed_at?: string | null;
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
  },
  comparables: RentComparable[] = []
): ListingSummary {
  const price = Number(row.price);
  const sqm = resolveListingSqm(row.sqm, row.title ?? null);
  const inv = row.listing_investment;
  const rent = resolveRentEstMonthly(price, inv?.rent_est ?? null);
  const grossRoiPct = resolveListingGrossRoiPct(price, rent, inv?.roi_gross ?? null);
  const listingPriceM2 = sqm && sqm > 0 ? price / sqm : null;
  const purchaseTaxAmount = price * (DEFAULT_ITP_PCT / 100);
  const totalCashInvested = price + purchaseTaxAmount + purchaseClosingCosts(price);

  const draft: Omit<ListingSummary, "opportunity"> = {
    listingId: row.id,
    postalCode: row.postal_code ?? null,
    pricePerSqm: listingPriceM2,
    sqm,
    sqmSource: sqm ? "listing" : null,
    sqmMismatchPct: null,
    roi: {
      rentEstMonthly: rent,
      purchasePrice: price,
      purchaseTaxPct: DEFAULT_ITP_PCT,
      purchaseTaxAmount,
      totalCashInvested,
      grossRoiPct,
      rentConfidence: inv?.rent_confidence ?? null,
      comparablesCount: inv?.comparables_count ?? comparables.length,
    },
    comparables,
    notary: null,
    neighborhood: {
      listingPriceM2,
      cpAvgPriceM2: null,
      vsCpPct: null,
    },
    officialMarket: [],
    serpavi: null,
    priceEvolution: {
      saleM2: [],
      rentM2: [],
      saleChangePct: 0,
      rentChangePct: 0,
      source: "estimated",
      sourceLabel: "Vista previa",
    },
    demographics: {
      note: "Demografía y notariado disponibles en planes Starter y Plus.",
    },
    localDevelopments: [],
    nearbyPlaces: { note: "Mapa de POIs próximamente." },
  };

  const publishedStub = opportunityStubFromPublishedListingsRow(
    {
      id: row.id,
      price,
      sqm,
      title: row.title,
      source_portal: row.source_portal,
      source_url: row.source_url,
      scraped_at: row.scraped_at,
      opportunity_score: row.opportunity_score,
      opportunity_discount_pct: row.opportunity_discount_pct,
      opportunity_valuation_mid: row.opportunity_valuation_mid,
      opportunity_engine_version: row.opportunity_engine_version,
      opportunity_discount_verified: row.opportunity_discount_verified,
      opportunity_needs_review: row.opportunity_needs_review,
      opportunity_data_confidence: row.opportunity_data_confidence,
    },
    { roi: grossRoiPct, rentConfidence: inv?.rent_confidence ?? null }
  );

  const opportunity = publishedStub
    ? publishedStub
    : hasPersistedOpportunityMetrics(row)
    ? resolveOpportunityMetricsForUi(
        {
          id: row.id,
          price,
          sqm,
          roi: grossRoiPct,
          sourcePortal: row.source_portal ?? null,
          title: row.title ?? null,
          sourceUrl: row.source_url ?? null,
          scrapedAt: row.scraped_at ?? null,
          rentConfidence: inv?.rent_confidence ?? null,
          opportunity_score: row.opportunity_score,
          opportunity_discount_pct: row.opportunity_discount_pct,
          opportunity_valuation_mid: row.opportunity_valuation_mid,
          opportunity_computed_at: row.opportunity_computed_at,
        },
        draft as ListingSummary,
        { displayRoi: grossRoiPct }
      )
    : computeOpportunityMetrics(
        {
          price,
          sqm,
          roi: grossRoiPct,
          sourcePortal: row.source_portal ?? null,
          title: row.title ?? null,
          propertyKind: (row.property_kind as string | null) ?? null,
          sourceUrl: row.source_url ?? null,
          scrapedAt: row.scraped_at ?? null,
          rentConfidence: inv?.rent_confidence ?? null,
        },
        draft as ListingSummary
      );

  return { ...draft, opportunity };
}