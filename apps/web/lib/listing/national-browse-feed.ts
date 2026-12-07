import type { getDbClient } from "@/lib/supabase/request-client";
import { isResidentialPropertyKind } from "@/lib/listing/residential-kind";
import { withListableFilter } from "@/lib/listing/listable-column-ready";

export const NATIONAL_BROWSE_MAX_AGE_DAYS = 45;
export const NATIONAL_BROWSE_PRICE_MIN = 28_000;
export const NATIONAL_BROWSE_PRICE_MAX = 180_000;

type Row = Record<string, unknown>;

function freshSinceIso(days: number = NATIONAL_BROWSE_MAX_AGE_DAYS) {
  return new Date(Date.now() - days * 86400000).toISOString();
}

function withinDays(scrapedAt: string | null | undefined, days: number): boolean {
  if (!scrapedAt) return false;
  const t = Date.parse(scrapedAt);
  if (!Number.isFinite(t)) return false;
  return Math.floor((Date.now() - t) / 86400000) <= days;
}

/** Reparte resultados por provincia (2 primeros dígitos del CP) para ver España en el feed. */
export function diversifyByPostalPrefix<T extends { postalCode?: string | null }>(
  cards: T[],
  limit: number
): T[] {
  if (cards.length <= limit) return cards;
  const buckets = new Map<string, T[]>();
  for (const c of cards) {
    const key = (c.postalCode ?? "").replace(/\D/g, "").slice(0, 2) || "00";
    const pile = buckets.get(key) ?? [];
    pile.push(c);
    buckets.set(key, pile);
  }
  const keys = [...buckets.keys()];
  const out: T[] = [];
  let round = 0;
  while (out.length < limit && buckets.size > 0 && round < limit * 3) {
    for (const key of keys) {
      const pile = buckets.get(key);
      if (!pile?.length) continue;
      out.push(pile.shift()!);
      if (!pile.length) buckets.delete(key);
      if (out.length >= limit) break;
    }
    round++;
  }
  return out;
}

export type NationalBrowseQuery = {
  cp?: string;
  limit: number;
  offset?: number;
  preferThumbnail?: boolean;
  maxAgeDays?: number;
  /** Si false, no filtra por is_listable (columna aún no migrada). */
  listableColumnReady?: boolean;
};

const LISTING_SELECT_MIN = `
  id, title, price, sqm, city, postal_code, ccaa, source_portal, source_url,
  thumbnail_url, bedrooms, bathrooms, scraped_at, property_kind,
  is_opportunity, opportunity_score, opportunity_discount_pct, opportunity_valuation_mid,
  opportunity_computed_at, price_drop_pct, price_previous,
  listing_investment ( rent_est, roi_gross, rent_confidence, comparables_count )
`;

export async function loadNationalBrowseRows(
  supabase: Awaited<ReturnType<typeof getDbClient>>,
  opts: NationalBrowseQuery
): Promise<Row[]> {
  const limit = Math.min(400, Math.max(20, opts.limit));
  const offset = Math.max(0, opts.offset ?? 0);
  const maxAge = opts.maxAgeDays ?? NATIONAL_BROWSE_MAX_AGE_DAYS;
  const fetchN = Math.min(500, limit * 4 + offset);

  async function query(preferThumb: boolean) {
    let q = supabase
      .from("listings")
      .select(LISTING_SELECT_MIN)
      .eq("status", "active")
      .eq("operation", "sale");
    q = withListableFilter(q, opts.listableColumnReady === true);
    q = q.gte("scraped_at", freshSinceIso(maxAge))
      .gte("price", NATIONAL_BROWSE_PRICE_MIN)
      .lte("price", NATIONAL_BROWSE_PRICE_MAX)
      .neq("source_portal", "demo")
      .order("scraped_at", { ascending: false })
      .range(offset, offset + fetchN - 1);

    if (opts.cp?.length === 5) q = q.eq("postal_code", opts.cp);
    if (preferThumb) q = q.not("thumbnail_url", "is", null);

    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []) as Row[];
  }

  const rows = await query(opts.preferThumbnail !== false);
  if (rows.length < limit && opts.preferThumbnail !== false) {
    const extra = await query(false);
    const seen = new Set(rows.map((r) => r.id));
    for (const r of extra) {
      if (!seen.has(r.id as string)) {
        rows.push(r);
        seen.add(r.id as string);
      }
    }
  }

  return rows.filter(
    (r) =>
      isResidentialPropertyKind(r.property_kind as string | null) &&
      withinDays(r.scraped_at as string | null, maxAge)
  );
}

export function scoreBrowseRow(r: Row): number {
  const price = Number(r.price);
  const score = r.opportunity_score != null ? Number(r.opportunity_score) : 0;
  const hasThumb = Boolean(r.thumbnail_url);
  const ageDays =
    r.scraped_at && Number.isFinite(Date.parse(r.scraped_at as string))
      ? Math.floor((Date.now() - Date.parse(r.scraped_at as string)) / 86400000)
      : 99;
  let bonus = 0;
  if (hasThumb) bonus += 18;
  if (ageDays <= 7) bonus += 10;
  if (price >= 45_000 && price <= 120_000) bonus += 12;
  if (Boolean(r.is_opportunity)) bonus += 25;
  return score + bonus;
}