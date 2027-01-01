import type { OpportunityCardData } from "@/components/ui/OpportunityCard";
import { primaryCatalogCount } from "@/lib/catalog/canonical-stats";
import { fetchCatalogStats } from "@/lib/catalog/fetch-catalog-stats.server";
import { cleanListingTitle } from "@/lib/listing/display-title";
import { computeDealNumbers } from "@/lib/listing/deal-numbers";
import { explainOpportunityScore } from "@/lib/listing/opportunity-score-breakdown";
import { isResidentialPropertyKind } from "@/lib/listing/residential-kind";
import { isEngineV2Active } from "@/lib/engine-v2/constants";
import { legacyCardWithoutV2Analysis } from "@/lib/engine-v2/feed-ranking";
import { isHomeVerifiedShowcaseEnabled } from "@/lib/seo/launch";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadMarketingFromFeedShowcase } from "@/lib/marketing/feed-showcase-marketing.server";
import { itpPctFromPostalCode } from "@/lib/marketing/resolve-listing-itp-pct";

/**
 * Snapshot de oportunidades para la web pública. Se genera en servidor con ISR
 * (la home NO llama a /api/opportunities) y devuelve tarjetas ligeras con
 * datos reales del radar. Si no hay base de datos o falla, devuelve vacío y
 * los componentes se ocultan.
 */

export type SnapshotBand = "50k" | "100k" | "200k" | "350k" | "top-descuentos";

export type Snapshot = {
  cards: OpportunityCardData[];
  listingsCount: number | null;
  generatedAt: string;
};

const FRESH_DAYS = 14;
const MIN_DISCOUNT = 4;
const MAX_CREDIBLE_DISCOUNT = 45;
const PRICE_MIN = 25_000;
const SQM_MIN = 30;

const SELECT = `
  id, title, price, sqm, city, postal_code, ccaa, source_url, thumbnail_url,
  bedrooms, bathrooms, scraped_at, property_kind,
  opportunity_score, opportunity_discount_pct, opportunity_valuation_mid,
  listing_investment ( rent_est, roi_gross, rent_confidence )
`;

type Row = Record<string, unknown>;

function inv(raw: unknown): { rent_est: number | null; roi_gross: number | null; rent_confidence: string | null } | null {
  const r = Array.isArray(raw) ? raw[0] : raw;
  return (r as never) ?? null;
}

function daysSince(iso: string | null): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? Math.max(0, Math.floor((Date.now() - t) / 86_400_000)) : null;
}

function rowToCard(r: Row): OpportunityCardData | null {
  const price = Number(r.price);
  if (!Number.isFinite(price) || price <= 0) return null;
  const photo = typeof r.thumbnail_url === "string" && r.thumbnail_url.startsWith("http") ? r.thumbnail_url : null;
  const i = inv(r.listing_investment);
  const rent = i?.rent_est != null ? Number(i.rent_est) : null;
  const discount = r.opportunity_discount_pct != null ? Number(r.opportunity_discount_pct) : null;
  const postal = (r.postal_code as string | null) ?? null;
  const deal = computeDealNumbers({
    price,
    rentMonthly: rent && rent > 0 ? rent : null,
    taxPct: itpPctFromPostalCode(postal),
  });
  const age = daysSince((r.scraped_at as string) ?? null);
  const breakdown = explainOpportunityScore({
    discountPct: discount,
    grossRoiPct: i?.roi_gross != null ? Number(i.roi_gross) : null,
    vsCpPct: null,
    scrapedAgeDays: age,
    rentConfidence: i?.rent_confidence ?? null,
  });
  return {
    id: String(r.id),
    href: `/app/listings/${r.id}`,
    title: cleanListingTitle(String(r.title ?? ""), (r.property_kind as string | null) ?? null) || null,
    city: (r.city as string | null) ?? null,
    province: null,
    photoUrl: photo,
    price,
    valuation: r.opportunity_valuation_mid != null ? Number(r.opportunity_valuation_mid) : null,
    discountPct: discount,
    roiNet: deal.netYieldPct != null ? Math.round(deal.netYieldPct * 10) / 10 : null,
    score: r.opportunity_score != null ? Math.round(Number(r.opportunity_score)) : null,
    sqm: r.sqm != null ? Math.round(Number(r.sqm)) : null,
    bedrooms: (r.bedrooms as number | null) ?? null,
    bathrooms: (r.bathrooms as number | null) ?? null,
    daysAgo: age,
    sourceUrl: (r.source_url as string | null) ?? null,
    scoreParts: breakdown?.parts ?? undefined,
  };
}

function diversify(cards: OpportunityCardData[], perCity: number, limit: number): OpportunityCardData[] {
  const seen = new Map<string, number>();
  const out: OpportunityCardData[] = [];
  for (const c of cards) {
    const key = c.city ?? "";
    const n = seen.get(key) ?? 0;
    if (n >= perCity) continue;
    seen.set(key, n + 1);
    out.push(c);
    if (out.length >= limit) break;
  }
  return out;
}

export async function getListingsCount(): Promise<number | null> {
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("feed_showcase_meta")
      .select("listings_count, showcase_count")
      .eq("id", 1)
      .maybeSingle();
    const showcase = Number(data?.showcase_count);
    const listings = Number(data?.listings_count);
    if (Number.isFinite(showcase) && showcase > 0) return showcase;
    if (Number.isFinite(listings) && listings > 0) return listings;
    const stats = await fetchCatalogStats(admin, null);
    if (stats) {
      const primary = primaryCatalogCount(stats);
      if (primary > 0) return primary;
    }
    return null;
  } catch {
    return null;
  }
}

/** Alias de vitrina verificada (ya no hay lectura pública de `listings`). */
export async function loadOpportunitiesPreview(opts: {
  priceMax?: number;
  limit?: number;
  perCity?: number;
}): Promise<OpportunityCardData[]> {
  return loadOpportunities({ ...opts, orderBy: "score" });
}

export async function loadOpportunities(opts: {
  priceMax?: number;
  limit?: number;
  perCity?: number;
  orderBy?: "score" | "discount";
}): Promise<OpportunityCardData[]> {
  const { priceMax = 600_000, limit = 12, perCity = 2, orderBy = "score" } = opts;
  try {
    const { cards: raw } = await loadMarketingFromFeedShowcase({
      limit: 200,
      orderBy: orderBy === "discount" ? "discount" : "score",
    });
    const cards = raw.filter((c) => c.price <= priceMax && c.price >= PRICE_MIN);
    return diversify(cards, perCity, limit);
  } catch {
    return [];
  }
}

function gateHomeCard(c: OpportunityCardData): OpportunityCardData {
  if (!isEngineV2Active()) return c;
  const gated = legacyCardWithoutV2Analysis({
    id: c.id,
    price: c.price,
    score: c.score,
    discountPct: c.discountPct,
    valuationMid: c.valuation,
    roi: c.roiNet,
    rentConfidence: null,
  });
  return {
    ...c,
    discountPct: gated.discountPct,
    valuation: gated.valuationMid,
    score: gated.score,
  };
}

async function loadHomeCards(): Promise<OpportunityCardData[]> {
  const useVerified = isHomeVerifiedShowcaseEnabled() || isEngineV2Active();
  if (useVerified) {
    return loadOpportunities({ priceMax: 350_000, limit: 12, perCity: 2, orderBy: "score" });
  }
  const preview = await loadOpportunitiesPreview({ priceMax: 350_000, limit: 12, perCity: 2 });
  return preview.map(gateHomeCard);
}

export async function getHomeSnapshot(): Promise<Snapshot> {
  const [cards, listingsCount] = await Promise.all([loadHomeCards(), getListingsCount()]);
  return { cards, listingsCount, generatedAt: new Date().toISOString() };
}

export const BAND_CONFIG: Record<
  string,
  { slug: string; label: string; title: string; description: string; priceMax: number; orderBy: "score" | "discount" }
> = {
  "hasta-50000-euros": {
    slug: "hasta-50000-euros",
    label: "Hasta 50.000 €",
    title: "Pisos baratos hasta 50.000 euros con descuento real",
    description: "Viviendas de hasta 50.000 € del radar, ordenadas por score y con descuento frente a su valoración.",
    priceMax: 50_000,
    orderBy: "score",
  },
  "hasta-100000-euros": {
    slug: "hasta-100000-euros",
    label: "Hasta 100.000 €",
    title: "Oportunidades inmobiliarias hasta 100.000 euros",
    description: "Pisos de hasta 100.000 € con descuento frente a valoración y rentabilidad estimada.",
    priceMax: 100_000,
    orderBy: "score",
  },
  "hasta-200000-euros": {
    slug: "hasta-200000-euros",
    label: "Hasta 200.000 €",
    title: "Pisos para invertir hasta 200.000 euros",
    description: "Oportunidades de hasta 200.000 € seleccionadas por datos: score, ROI neto y descuento.",
    priceMax: 200_000,
    orderBy: "score",
  },
  "mayores-descuentos": {
    slug: "mayores-descuentos",
    label: "Mayores descuentos",
    title: "Pisos por debajo de mercado: mayores descuentos",
    description: "Las viviendas con mayor descuento frente a su valoración notarial u oficial de referencia.",
    priceMax: 600_000,
    orderBy: "discount",
  },
};
