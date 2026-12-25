import { cleanListingTitle } from "@/lib/listing/display-title";
import { isResidentialPropertyKind } from "@/lib/listing/residential-kind";
import { listingWithinFreshWindow } from "@/lib/listing/opportunity-qualify";
import { shouldFilterFeedByListable, withListableFilter } from "@/lib/listing/listable-column-ready";
import { applyCdnCacheHeaders, CDN_PUBLIC_MEDIUM } from "@/lib/api/cdn-cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

export const revalidate = 120;

/**
 * Contraportada pública del landing: chollos reales del scraper.
 * Sin auth — solo campos que ya son públicos en el anuncio de origen.
 *
 * Reglas duras (mismas que el feed): vivienda residencial, anuncio
 * fresco y descuento dentro de rango plausible. Un descuento del 99 %
 * es siempre un valoración mal calculada, no un chollo.
 */
const MAX_CREDIBLE_DISCOUNT = 45;
const MIN_DISCOUNT = 12;
/** Top de la home: pisos «interesantes» de inversión real, no chalets de lujo. */
const HERO_PRICE_MIN = 40_000;
const HERO_PRICE_MAX = 350_000;
const HERO_SQM_MIN = 45;

export async function GET() {
  const supabase = createAdminClient();
  const listableReady = await shouldFilterFeedByListable();

  let q = supabase
    .from("listings")
    .select(
      "id, title, price, city, postal_code, thumbnail_url, source_portal, bedrooms, sqm, property_kind, scraped_at, opportunity_discount_pct, opportunity_valuation_mid"
    )
    .eq("status", "active")
    .eq("operation", "sale");
  q = withListableFilter(q, listableReady);
  const { data, error } = await q
    .gte("opportunity_discount_pct", MIN_DISCOUNT)
    .lte("opportunity_discount_pct", MAX_CREDIBLE_DISCOUNT)
    .gte("price", HERO_PRICE_MIN)
    .lte("price", HERO_PRICE_MAX)
    .gte("sqm", HERO_SQM_MIN)
    .neq("source_portal", "demo")
    .order("opportunity_discount_pct", { ascending: false })
    .limit(90);

  if (error) {
    return NextResponse.json({ items: [] });
  }

  const items = (data ?? [])
    .filter(
      (r) =>
        isResidentialPropertyKind(r.property_kind as string | null) &&
        listingWithinFreshWindow(r.scraped_at as string | null)
    )
    .slice(0, 24)
    .map((r) => ({
      id: r.id as string,
      title: cleanListingTitle((r.title as string) ?? "", r.property_kind as string | null),
      price: Number(r.price),
      city: (r.city as string) ?? null,
      postalCode: (r.postal_code as string) ?? null,
      thumbnailUrl: (r.thumbnail_url as string) ?? null,
      sourcePortal: (r.source_portal as string) ?? null,
      bedrooms: (r.bedrooms as number) ?? null,
      sqm: (r.sqm as number) ?? null,
      discountPct: r.opportunity_discount_pct != null ? Number(r.opportunity_discount_pct) : null,
      valuationMid: r.opportunity_valuation_mid != null ? Number(r.opportunity_valuation_mid) : null,
    }));

  const res = NextResponse.json({ items });
  applyCdnCacheHeaders(res, CDN_PUBLIC_MEDIUM);
  return res;
}
