import type { OpportunityCardData } from "@/components/ui/OpportunityCard";
import { cleanListingTitle } from "@/lib/listing/display-title";
import { computeDealNumbers } from "@/lib/listing/deal-numbers";
import { isBankServicerPortal } from "@/lib/listing/bank-portals";
import { explainOpportunityScore } from "@/lib/listing/opportunity-score-breakdown";
import { isResidentialPropertyKind } from "@/lib/listing/residential-kind";
import { ACTIVE_ENGINE_VERSION, isEngineV2Active } from "@/lib/engine-v2/constants";
import { createPublicClient } from "@/lib/supabase/public";

export type ShowcaseVerifiedRow = OpportunityCardData & { sourcePortal?: string | null };

const FRESH_DAYS = 30;
const PRICE_MIN = 25_000;
const SQM_MIN = 30;
const MAX_DISCOUNT = 35;

const SELECT = `
  id, title, price, sqm, city, postal_code, ccaa, source_portal, source_url, thumbnail_url,
  bedrooms, bathrooms, scraped_at, property_kind,
  opportunity_score, opportunity_discount_pct, opportunity_valuation_mid,
  opportunity_discount_verified, opportunity_data_confidence,
  listing_investment ( rent_est, roi_gross, rent_confidence )
`;

type Row = Record<string, unknown>;

function confidenceOk(raw: unknown): boolean {
  const c = String(raw ?? "").toUpperCase();
  return c === "A" || c === "B";
}

function photoKey(url: string | null): string | null {
  if (!url || !url.startsWith("http")) return null;
  try {
    const u = new URL(url);
    return u.pathname.replace(/\/w\d+.*$/, "").toLowerCase();
  } catch {
    return url.slice(0, 120);
  }
}

function isAiOrFacadePhoto(url: string | null): boolean {
  if (!url) return true;
  const lower = url.toLowerCase();
  if (/dalle|midjourney|stable.?diff|generat|fake|placeholder|unsplash\.com\/photo-[a-z0-9]+-facade/i.test(lower)) {
    return true;
  }
  return false;
}

function daysSince(iso: string | null): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? Math.max(0, Math.floor((Date.now() - t) / 86_400_000)) : null;
}

function inv(raw: unknown) {
  const r = Array.isArray(raw) ? raw[0] : raw;
  return r as { rent_est: number | null; roi_gross: number | null; rent_confidence: string | null } | null;
}

function rowToCard(r: Row): ShowcaseVerifiedRow | null {
  if (!r.opportunity_discount_verified) return null;
  if (!confidenceOk(r.opportunity_data_confidence)) return null;
  const price = Number(r.price);
  if (!Number.isFinite(price) || price < PRICE_MIN) return null;
  const thumb = typeof r.thumbnail_url === "string" ? r.thumbnail_url : null;
  if (!thumb?.startsWith("http") || isAiOrFacadePhoto(thumb)) return null;
  const discount = r.opportunity_discount_pct != null ? Number(r.opportunity_discount_pct) : null;
  if (discount == null || discount <= 0 || discount > MAX_DISCOUNT) return null;
  const i = inv(r.listing_investment);
  const rent = i?.rent_est != null ? Number(i.rent_est) : null;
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
    province: (r.ccaa as string | null) ?? null,
    photoUrl: thumb,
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
    sourcePortal: (r.source_portal as string | null) ?? null,
  };
}

export function dedupeShowcaseCards(cards: ShowcaseVerifiedRow[], limit: number): ShowcaseVerifiedRow[] {
  const seenPhoto = new Set<string>();
  const seenId = new Set<string>();
  const out: ShowcaseVerifiedRow[] = [];
  for (const c of cards) {
    if (seenId.has(c.id)) continue;
    const pk = photoKey(c.photoUrl);
    if (pk && seenPhoto.has(pk)) continue;
    if (pk) seenPhoto.add(pk);
    seenId.add(c.id);
    out.push(c);
    if (out.length >= limit) break;
  }
  return out;
}

export type LoadShowcaseOpts = {
  limit?: number;
  orderBy?: "score" | "discount" | "roi";
  bankOnly?: boolean;
  ccaa?: string;
  cityIlike?: string;
  postalPrefix?: string;
};

export async function loadShowcaseVerified(opts: LoadShowcaseOpts = {}): Promise<{
  cards: ShowcaseVerifiedRow[];
  totalVerified: number;
}> {
  const supabase = createPublicClient();
  if (!supabase) return { cards: [], totalVerified: 0 };
  const since = new Date(Date.now() - FRESH_DAYS * 86_400_000).toISOString();
  const limit = opts.limit ?? 12;
  try {
    let q = supabase
      .from("listings")
      .select(SELECT)
      .eq("status", "active")
      .eq("operation", "sale")
      .eq("opportunity_discount_verified", true)
      .eq("opportunity_needs_review", false)
      .in("opportunity_data_confidence", ["A", "B"])
      .not("thumbnail_url", "is", null)
      .not("opportunity_valuation_mid", "is", null)
      .gte("scraped_at", since)
      .gte("price", PRICE_MIN)
      .gte("sqm", SQM_MIN)
      .gte("opportunity_discount_pct", 4)
      .lte("opportunity_discount_pct", MAX_DISCOUNT)
      .neq("source_portal", "demo")
      .limit(400);

    if (isEngineV2Active()) {
      q = q.eq("opportunity_engine_version", ACTIVE_ENGINE_VERSION);
    }
    if (opts.bankOnly) {
      q = q.in("source_portal", [...["hipoges", "solvia", "altamira", "servihabitat"]]);
    }
    if (opts.ccaa) q = q.eq("ccaa", opts.ccaa);
    if (opts.cityIlike) q = q.ilike("city", opts.cityIlike);
    if (opts.postalPrefix) q = q.like("postal_code", `${opts.postalPrefix}%`);

    const order = opts.orderBy ?? "score";
    if (order === "discount") q = q.order("opportunity_discount_pct", { ascending: false });
    else if (order === "roi") {
      q = q.order("opportunity_score", { ascending: false, nullsFirst: false });
    } else {
      q = q.order("opportunity_score", { ascending: false, nullsFirst: false });
    }

    const { data, error } = await q;
    if (error || !data) return { cards: [], totalVerified: 0 };

    const mapped = (data as Row[])
      .filter((r) => isResidentialPropertyKind((r.property_kind as string | null) ?? null))
      .filter((r) => !opts.bankOnly || isBankServicerPortal(r.source_portal as string))
      .map(rowToCard)
      .filter((c): c is ShowcaseVerifiedRow => c !== null);

    const cards = dedupeShowcaseCards(mapped, limit);
    return { cards, totalVerified: mapped.length };
  } catch {
    return { cards: [], totalVerified: 0 };
  }
}

export async function countShowcaseVerified(opts: Omit<LoadShowcaseOpts, "limit" | "orderBy">): Promise<number> {
  const { totalVerified } = await loadShowcaseVerified({ ...opts, limit: 500 });
  return totalVerified;
}