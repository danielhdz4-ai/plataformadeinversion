import { cleanListingTitle } from "@/lib/listing/display-title";
import { isResidentialPropertyKind } from "@/lib/listing/residential-kind";
import {
  displayDiscountFromShowcaseRow,
  displayRoiFromShowcaseRow,
} from "@/lib/listing/showcase-surface-policy";
import { applyCdnCacheHeaders, CDN_PUBLIC_MEDIUM } from "@/lib/api/cdn-cache";
import { loadVerifiedShowcaseSurfaceRows } from "@/lib/opportunities/load-verified-showcase-surface.server";
import { NextResponse } from "next/server";

export const revalidate = 120;

const HERO_PRICE_MIN = 40_000;
const HERO_PRICE_MAX = 350_000;
const HERO_SQM_MIN = 45;
const HERO_LIMIT = 24;

export async function GET() {
  const rows = await loadVerifiedShowcaseSurfaceRows({ requireResidential: true });
  const items = rows
    .filter(
      (r) =>
        isResidentialPropertyKind(r.property_kind) &&
        Number(r.price) >= HERO_PRICE_MIN &&
        Number(r.price) <= HERO_PRICE_MAX &&
        (r.sqm ?? 0) >= HERO_SQM_MIN &&
        r.source_portal !== "demo"
    )
    .sort((a, b) => (Number(b.discount_pct) || 0) - (Number(a.discount_pct) || 0))
    .slice(0, HERO_LIMIT)
    .map((r) => {
      const roi = displayRoiFromShowcaseRow(r);
      const discountPct = displayDiscountFromShowcaseRow(r);
      return {
        id: String(r.listing_id),
        title: cleanListingTitle((r.title as string) ?? "", r.property_kind as string | null),
        price: Number(r.price),
        city: (r.city as string) ?? null,
        postalCode: (r.postal_code as string) ?? null,
        thumbnailUrl: (r.thumbnail_url as string) ?? null,
        sourcePortal: (r.source_portal as string) ?? null,
        bedrooms: (r.bedrooms as number) ?? null,
        sqm: (r.sqm as number) ?? null,
        discountPct,
        valuationMid: r.valuation_mid != null ? Number(r.valuation_mid) : null,
        roiGross: roi,
        discountVerified: true,
        rentConfidence: r.rent_confidence ?? null,
      };
    });

  const res = NextResponse.json({ items });
  applyCdnCacheHeaders(res, CDN_PUBLIC_MEDIUM);
  return res;
}