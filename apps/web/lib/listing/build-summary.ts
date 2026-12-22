import { resolveDisplayGrossRoiPct } from "@/lib/listing/gross-roi";
import { resolveUnifiedRentAndGrossRoi } from "@/lib/listing/unified-rent-roi";
import { resolveCoherentSqm } from "@/lib/listing/listing-data-quality";
import { computeInvestmentPerspective } from "@/lib/listing/investment-perspective";
import { computeOpportunityMetrics } from "@/lib/listing/opportunity-metrics";
import { opportunityStubFromPublishedListingsRow } from "@/lib/engine-v2/canonical-opportunity";
import {
  hasPersistedOpportunityMetrics,
  resolveOpportunityMetricsForUi,
} from "@/lib/listing/resolve-opportunity-metrics";
import { resolveRentEstMonthly } from "@/lib/listing/rent-est";
import type { ListingSummary, RentComparable, SerpaviMunicipalRent } from "@/lib/listing/summary-types";
import { enrichNotaryPortal } from "@/lib/notariado/enrich-portal-from-stats";
import { portalFromNotaryRaw } from "@/lib/notariado/normalize-portal";

import type { ListingCensusSection } from "@/lib/listing/census-types";
import { DEFAULT_ITP_PCT } from "@/lib/listing/tax-itp";

import { buildPriceEvolutionFromNotary } from "@/lib/listing/price-evolution-from-notary";

/** Desarrollos de referencia Barcelona área metropolitana (roadmap datos en vivo). */
export const BARCELONA_DEVELOPMENTS = [
  {
    title: "Ampliación L9 metro Barcelona",
    category: "Infraestructura",
    year: "2026",
    description: "Mejora de conectividad en área metropolitana.",
  },
  {
    title: "Estación La Sagrera",
    category: "Infraestructura",
    year: "2026",
    description: "Nodo ferroviario — demanda de vivienda en corredor.",
  },
  {
    title: "Parque empresarial 22@",
    category: "Empresarial",
    year: "2026",
    description: "Talento y demanda de alquiler en Barcelona.",
  },
] as const;

type ListingRow = {
  id: string;
  price: number;
  sqm: number | null;
  postal_code: string | null;
  ccaa?: string | null;
  source_portal?: string | null;
  title?: string | null;
  property_kind?: string | null;
  source_url?: string | null;
  scraped_at?: string | null;
  listing_investment?: {
    rent_est: number | null;
    roi_gross: number | null;
    rent_confidence: string | null;
    comparables_count: number;
  } | null;
  opportunity_score?: number | null;
  opportunity_discount_pct?: number | null;
  opportunity_valuation_mid?: number | null;
  opportunity_computed_at?: string | null;
  is_opportunity?: boolean | null;
  opportunity_engine_version?: string | null;
  opportunity_discount_verified?: boolean | null;
  opportunity_needs_review?: boolean | null;
  opportunity_data_confidence?: string | null;
};

export function buildListingSummary(
  row: ListingRow,
  comparables: RentComparable[],
  notary: Record<string, unknown> | null,
  officialMarket: { source: string; period: string; metrics: Record<string, unknown> }[],
  itpPct: number = DEFAULT_ITP_PCT,
  census: ListingCensusSection | null = null,
  catastralSurfaceM2: number | null = null,
  serpavi: SerpaviMunicipalRent | null = null
): ListingSummary {
  const inv = row.listing_investment;
  const price = Number(row.price);
  // Superficie: la del anuncio manda; si falta, se usa la catastral verificada.
  const listingSqm = row.sqm && row.sqm > 0 ? row.sqm : null;
  const catastralSqm =
    catastralSurfaceM2 != null && catastralSurfaceM2 >= 18 && catastralSurfaceM2 <= 1000
      ? catastralSurfaceM2
      : null;
  const sqmVerdict = resolveCoherentSqm(listingSqm, catastralSqm);
  const sqmResolved = sqmVerdict?.sqm ?? null;
  const sqmSource: "listing" | "catastro" | null = sqmVerdict?.source ?? null;
  const purchaseTaxAmount = price * (itpPct / 100);
  const totalCashInvested = price + purchaseTaxAmount;
  /** ROI/renta de escaparate: solo inversión almacenada (misma base que getListingPublicView). SERPAVI va en `summary.serpavi`, no recalcula ROI. */
  const unified = resolveUnifiedRentAndGrossRoi({
    price,
    sqm: sqmResolved,
    storedRent: inv?.rent_est ?? null,
    storedRoiGross: inv?.roi_gross ?? null,
    serpavi: null,
  });
  const rent =
    unified?.rentMonthly ?? resolveRentEstMonthly(price, inv?.rent_est ?? null);
  const grossRoiPct =
    unified?.grossRoiPct ??
    resolveDisplayGrossRoiPct(price, rent, inv?.roi_gross ?? null, {
      rent_confidence: inv?.rent_confidence ?? null,
      comparables_count: inv?.comparables_count ?? null,
    });

  const listingPriceM2 = sqmResolved != null ? price / sqmResolved : null;
  const cpAvg = notary?.price_m2 != null ? Number(notary.price_m2) : null;
  const vsCpPct =
    listingPriceM2 != null && cpAvg != null && cpAvg > 0
      ? ((listingPriceM2 - cpAvg) / cpAvg) * 100
      : null;

  const notarySummary = notary
    ? {
        priceM2: notary.price_m2 != null ? Number(notary.price_m2) : null,
        avgPrice: notary.avg_price != null ? Number(notary.avg_price) : null,
        avgSurface: notary.avg_surface != null ? Number(notary.avg_surface) : null,
        operationsCount:
          notary.operations_count != null ? Number(notary.operations_count) : null,
        period: (notary.period as string) ?? null,
        esEstimado: Boolean(notary.es_estimado),
        portal: enrichNotaryPortal(portalFromNotaryRaw(notary.raw ?? null), {
          priceM2: notary.price_m2 != null ? Number(notary.price_m2) : null,
          operationsCount:
            notary.operations_count != null ? Number(notary.operations_count) : null,
          period: (notary.period as string) ?? null,
          postalCode: row.postal_code,
          avgPrice: notary.avg_price != null ? Number(notary.avg_price) : null,
          avgSurface: notary.avg_surface != null ? Number(notary.avg_surface) : null,
          esEstimado: Boolean(notary.es_estimado),
        }),
      }
    : null;

  const draft: Omit<ListingSummary, "opportunity"> = {
    listingId: row.id,
    postalCode: row.postal_code,
    pricePerSqm: listingPriceM2,
    sqm: sqmResolved,
    sqmSource,
    sqmMismatchPct: sqmVerdict?.mismatchPct ?? null,
    roi: {
      rentEstMonthly: rent,
      purchasePrice: price,
      purchaseTaxPct: itpPct,
      purchaseTaxAmount,
      totalCashInvested,
      grossRoiPct,
      rentConfidence: inv?.rent_confidence ?? null,
      comparablesCount: inv?.comparables_count ?? comparables.length,
    },
    comparables,
    notary: notarySummary,
    neighborhood: {
      listingPriceM2,
      cpAvgPriceM2: cpAvg,
      vsCpPct,
    },
    officialMarket,
    serpavi: serpavi
      ? {
          ...serpavi,
          vsEstimatedRentPct:
            rent != null && sqmResolved != null && sqmResolved > 0 && serpavi.rentM2Month > 0
              ? Math.round(
                  ((rent / sqmResolved - serpavi.rentM2Month) / serpavi.rentM2Month) * 1000
                ) / 10
              : null,
        }
      : null,
    priceEvolution: buildPriceEvolutionFromNotary(cpAvg, notarySummary),
    demographics: census ?? {
      note: "Sin sección censal INE para este punto. Usa mercado notarial del CP como proxy.",
    },
    localDevelopments: [],
    nearbyPlaces: {
      note: "Mapa de POIs (educación, transporte, salud) — próxima iteración con OSM.",
    },
  };

  const publishedStub = opportunityStubFromPublishedListingsRow(
    {
      id: row.id,
      price,
      sqm: sqmResolved,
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
    {
      roi: grossRoiPct,
      rentConfidence: inv?.rent_confidence ?? null,
      priceDropPct: (row as { price_drop_pct?: number | null }).price_drop_pct ?? null,
    }
  );

  const opportunity = publishedStub
    ? publishedStub
    : hasPersistedOpportunityMetrics(row)
    ? resolveOpportunityMetricsForUi(
        {
          id: row.id,
          price,
          sqm: sqmResolved,
          roi: grossRoiPct,
          sourcePortal: row.source_portal,
          title: row.title,
          sourceUrl: row.source_url,
          scrapedAt: row.scraped_at,
          rentConfidence: inv?.rent_confidence ?? null,
          priceDropPct: (row as { price_drop_pct?: number | null }).price_drop_pct ?? null,
          opportunity_score: row.opportunity_score,
          opportunity_discount_pct: row.opportunity_discount_pct,
          opportunity_valuation_mid: row.opportunity_valuation_mid,
          opportunity_computed_at: row.opportunity_computed_at,
          is_opportunity: row.is_opportunity ?? undefined,
          opportunity_engine_version: row.opportunity_engine_version,
          opportunity_discount_verified: row.opportunity_discount_verified,
          opportunity_needs_review: row.opportunity_needs_review,
          opportunity_data_confidence: row.opportunity_data_confidence,
        },
        draft as ListingSummary,
        {
          displayRoi: grossRoiPct,
          engineV2: String(row.opportunity_engine_version ?? "").startsWith("v2-"),
          discountVerified: Boolean(row.opportunity_discount_verified),
          needsReview: Boolean(row.opportunity_needs_review),
          dataConfidence: row.opportunity_data_confidence ?? null,
        }
      )
    : computeOpportunityMetrics(
        {
          price,
          sqm: sqmResolved,
          roi: grossRoiPct,
          sourcePortal: row.source_portal,
          title: row.title,
          propertyKind: (row.property_kind as string | null) ?? null,
          sourceUrl: row.source_url,
          scrapedAt: row.scraped_at,
          rentConfidence: inv?.rent_confidence ?? null,
          priceDropPct: (row as { price_drop_pct?: number | null }).price_drop_pct ?? null,
        },
        draft as ListingSummary
      );

  const full = { ...draft, opportunity: opportunity! };
  return {
    ...full,
    investmentPerspective: computeInvestmentPerspective(full, price),
  };
}
