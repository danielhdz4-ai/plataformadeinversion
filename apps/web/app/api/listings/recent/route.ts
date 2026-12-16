import { applyPublicFeedDisplayPolicy } from "@/lib/engine-v2/feed-ranking";
import { cleanListingTitle } from "@/lib/listing/display-title";
import { shouldFilterFeedByListable, withListableFilter } from "@/lib/listing/listable-column-ready";
import { publicRentRoiFromListingRecord } from "@/lib/listing/get-listing-public-view";
import { resolveListingSqm } from "@/lib/listing/resolve-sqm";
import { isResidentialPropertyKind } from "@/lib/listing/residential-kind";
import { hasSaneSalePrice } from "@/lib/listing/price-sanity";
import {
  dbErrorFromUnknown,
  isLikelyUnreachable,
  publicDbError,
  unreachableSupabasePayload,
} from "@/lib/ops/db-api-errors";
import { probeSupabase } from "@/lib/ops/verify-supabase";
import { entitlementsFor, applyShowcaseLimit, redactSourceUrl } from "@/lib/platform/entitlements";
import { getRequestPlanContext } from "@/lib/platform/plan-context";
import { getDbClient, requireAppUser } from "@/lib/supabase/request-client";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** TTL en memoria por proceso (60 s) para /api/listings/recent (evita 7–12 s por request). */
const RECENT_TTL_MS = 60_000;
const recentCache = new Map<string, { at: number; payload: unknown }>();

const SELECT = `
  id, title, price, sqm, city, postal_code, source_portal, source_url,
  thumbnail_url, bedrooms, bathrooms, scraped_at, created_at, property_kind,
  is_opportunity, opportunity_score, opportunity_discount_pct, opportunity_valuation_mid,
  opportunity_engine_version, opportunity_discount_verified, opportunity_data_confidence, opportunity_needs_review,
  listing_investment ( rent_est, roi_gross, rent_confidence, comparables_count )
`;

function invRow(raw: unknown): {
  rent_est: number | null;
  roi_gross: number | null;
  rent_confidence: string | null;
  comparables_count: number;
} | null {
  if (Array.isArray(raw)) return (raw[0] as ReturnType<typeof invRow>) ?? null;
  return (raw as ReturnType<typeof invRow>) ?? null;
}

export async function GET(req: NextRequest) {
  const auth = await requireAppUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error, code: "AUTH" }, { status: auth.status });
  }

  const p = req.nextUrl.searchParams;
  const limit = Math.min(80, Math.max(1, Number(p.get("limit") ?? 24)));
  const since = p.get("since");
  const order = p.get("order") === "scraped" ? "scraped_at" : "created_at";
  const cacheKey = `${order}:${limit}:${since ?? ""}:${auth.user?.id ?? "anon"}`;
  const cached = recentCache.get(cacheKey);
  if (cached && Date.now() - cached.at < RECENT_TTL_MS) {
    const res = NextResponse.json(cached.payload);
    res.headers.set("Cache-Control", "private, s-maxage=60, stale-while-revalidate=120");
    res.headers.set("X-Cache", "HIT");
    return res;
  }

  const supabase = await getDbClient();

  try {
    const listableReady = await shouldFilterFeedByListable();
    let q = supabase
      .from("listings")
      .select(SELECT)
      .eq("status", "active")
      .eq("operation", "sale");
    q = withListableFilter(q, listableReady);
    q = q
      .neq("source_portal", "demo")
      .order(order, { ascending: false })
      .limit(limit * 2);

    if (since) {
      const t = Date.parse(since);
      if (Number.isFinite(t)) q = q.gte(order, new Date(t).toISOString());
    }

    const { data, error } = await q;
    if (error) throw error;

    const rows = (data ?? []).filter(
      (r) =>
        isResidentialPropertyKind(r.property_kind as string | null) &&
        hasSaneSalePrice(Number(r.price))
    );

    const { planId, user, isAdmin } = await getRequestPlanContext();
    const ent = entitlementsFor(isAdmin ? "plus" : planId, { loggedIn: Boolean(user) });

    const items = rows
      .map((r) => {
        const inv = invRow(r.listing_investment);
        const price = Number(r.price);
        const sqm = resolveListingSqm(r.sqm as number | null, r.title as string | null);
        const { roi, rentEst: rent } = publicRentRoiFromListingRecord(r as Record<string, unknown>);
        const policy = applyPublicFeedDisplayPolicy({
          id: r.id as string,
          price,
          score: r.opportunity_score != null ? Number(r.opportunity_score) : null,
          discountPct:
            r.opportunity_discount_pct != null ? Number(r.opportunity_discount_pct) : null,
          valuationMid:
            r.opportunity_valuation_mid != null ? Number(r.opportunity_valuation_mid) : null,
          roi,
          rentConfidence: inv?.rent_confidence ?? null,
          scoreVersion: (r.opportunity_engine_version as string | null) ?? null,
          discountVerified: Boolean(r.opportunity_discount_verified),
          dataConfidence: (r.opportunity_data_confidence as string | null) ?? null,
          needsReview: Boolean(r.opportunity_needs_review),
        });
        return redactSourceUrl(
          {
            id: r.id as string,
            title: cleanListingTitle(r.title as string, r.property_kind as string | null),
            city: r.city as string | null,
            postalCode: r.postal_code as string | null,
            price,
            sqm,
            bedrooms: r.bedrooms as number | null,
            bathrooms: r.bathrooms as number | null,
            sourcePortal: r.source_portal as string | null,
            sourceUrl: r.source_url as string | null,
            thumbnailUrl: r.thumbnail_url as string | null,
            scrapedAt: r.scraped_at as string | null,
            ingestedAt: (r.created_at as string) ?? (r.scraped_at as string | null),
            roi,
            rentEst: rent,
            discountPct: policy.discountPct,
            score: policy.score,
            valuationMid: policy.valuationMid,
          },
          ent
        );
      })
      .slice(0, limit);

    const packaged = applyShowcaseLimit(items, ent);

    const payload = {
      items: packaged.items,
      hiddenByPlan: packaged.totalHidden,
      generatedAt: new Date().toISOString(),
      order,
    };
    if (recentCache.size > 200) {
      recentCache.clear();
    }
    recentCache.set(cacheKey, { at: Date.now(), payload });

    const res = NextResponse.json(payload);
    res.headers.set("Cache-Control", "private, s-maxage=60, stale-while-revalidate=120");
    res.headers.set("X-Cache", "MISS");
    return res;
  } catch (e) {
    const message = dbErrorFromUnknown(e);
    if (isLikelyUnreachable(message)) {
      const probe = await probeSupabase();
      return NextResponse.json(unreachableSupabasePayload(probe), { status: 503 });
    }
    return NextResponse.json(
      { error: publicDbError("api/listings/recent", message), code: "DB" },
      { status: 500 }
    );
  }
}