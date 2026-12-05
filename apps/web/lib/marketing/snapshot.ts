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
import { createPublicClient } from "@/lib/supabase/public";
import { loadShowcaseVerified } from "@/lib/marketing/showcase-verified.server";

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
  const deal = computeDealNumbers({ price, rentMonthly: rent && rent > 0 ? rent : null });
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
  const supabase = createPublicClient();
  if (!supabase) return null;
  try {
    const stats = await fetchCatalogStats(supabase, null);
    if (stats) {
      const primary = primaryCatalogCount(stats);
      if (primary > 0) return primary;
    }
    const { count } = await supabase
      .from("listings")
      .select("id", { count: "exact", head: true })
      .eq("status", "active")
      .eq("operation", "sale");
    return count ?? null;
  } catch {
    return null;
  }
}

/** Pre-lanzamiento (`HOME_VERIFIED=off`): ranking sin exigir badge verificado en columna. */
export async function loadOpportunitiesPreview(opts: {
  priceMax?: number;
  limit?: number;
  perCity?: number;
}): Promise<OpportunityCardData[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { priceMax = 600_000, limit = 12, perCity = 2 } = opts;
  const since = new Date(Date.now() - FRESH_DAYS * 86_400_000).toISOString();
  try {
    const { data, error } = await supabase
      .from("listings")
      .select(SELECT)
      .eq("status", "active")
      .eq("operation", "sale")
      .not("thumbnail_url", "is", null)
      .gte("scraped_at", since)
      .gte("price", PRICE_MIN)
      .lte("price", priceMax)
      .gte("sqm", SQM_MIN)
      .neq("source_portal", "demo")
      .order("opportunity_score", { ascending: false, nullsFirst: false })
      .limit(200);
    if (error || !data) return [];
    const cards = (data as Row[])
      .filter((r) => isResidentialPropertyKind((r.property_kind as string | null) ?? null))
      .map(rowToCard)
      .filter((c): c is OpportunityCardData => c !== null);
    return diversify(cards, perCity, limit);
  } catch {
    return [];
  }
}

export async function loadOpportunities(opts: {
  priceMax?: number;
  limit?: number;
  perCity?: number;
  orderBy?: "score" | "discount";
}): Promise<OpportunityCardData[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { priceMax = 600_000, limit = 12, perCity = 2, orderBy = "score" } = opts;
  const since = new Date(Date.now() - FRESH_DAYS * 86_400_000).toISOString();
  try {
    let q = supabase
      .from("listings")
      .select(SELECT)
      .eq("status", "active")
      .eq("operation", "sale")
      .eq("is_opportunity", true)
      .eq("opportunity_discount_verified", true)
      .not("thumbnail_url", "is", null)
      .not("opportunity_valuation_mid", "is", null)
      .gte("scraped_at", since)
      .gte("price", PRICE_MIN)
      .lte("price", priceMax)
      .gte("sqm", SQM_MIN)
      .gte("opportunity_discount_pct", MIN_DISCOUNT)
      .lte("opportunity_discount_pct", MAX_CREDIBLE_DISCOUNT)
      .neq("source_portal", "demo")
      .limit(200);
    q =
      orderBy === "discount"
        ? q.order("opportunity_discount_pct", { ascending: false })
        : q.order("opportunity_score", { ascending: false, nullsFirst: false });
    const { data, error } = await q;
    if (error || !data) return [];
    const cards = (data as Row[])
      .filter((r) => isResidentialPropertyKind((r.property_kind as string | null) ?? null))
      .map(rowToCard)
      .filter((c): c is OpportunityCardData => c !== null);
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
  const useVerified =
    isHomeVerifiedShowcaseEnabled() || isEngineV2Active();
  if (useVerified) {
    const { cards } = await loadShowcaseVerified({
      limit: 12,
      orderBy: "score",
      bankOnly: false,
    });
    if (cards.length >= 3) return cards;
    if (isHomeVerifiedShowcaseEnabled()) {
      return loadOpportunities({ priceMax: 350_000, limit: 12, perCity: 2 });
    }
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
