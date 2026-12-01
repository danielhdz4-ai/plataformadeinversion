import { cleanListingTitle } from "@/lib/listing/display-title";
import { grossRoiForDisplay } from "@/lib/listing/display-roi";
import { resolveListingGrossRoiPct } from "@/lib/listing/gross-roi";
import { resolveRentEstMonthly } from "@/lib/listing/rent-est";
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

const SELECT = `
  id, title, price, sqm, city, postal_code, source_portal, source_url,
  thumbnail_url, bedrooms, bathrooms, scraped_at, created_at, property_kind,
  is_opportunity, opportunity_score, opportunity_discount_pct, opportunity_valuation_mid,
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

  const supabase = await getDbClient();

  try {
    let q = supabase
      .from("listings")
      .select(SELECT)
      .eq("status", "active")
      .eq("operation", "sale")
      .neq("source_portal", "demo")
      .order(order, { ascending: false })
      .limit(limit);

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

    const items = rows.map((r) => {
      const inv = invRow(r.listing_investment);
      const price = Number(r.price);
      const sqm = resolveListingSqm(r.sqm as number | null, r.title as string | null);
      const rent = resolveRentEstMonthly(price, inv?.rent_est ?? null);
      const roi = grossRoiForDisplay(
        resolveListingGrossRoiPct(price, rent, inv?.roi_gross ?? null),
        inv?.rent_confidence ?? null,
        inv?.comparables_count ?? null,
        { salePrice: price, rentEstMonthly: rent }
      );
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
          discountPct:
            r.opportunity_discount_pct != null ? Number(r.opportunity_discount_pct) : null,
          score: r.opportunity_score != null ? Number(r.opportunity_score) : null,
          valuationMid:
            r.opportunity_valuation_mid != null ? Number(r.opportunity_valuation_mid) : null,
        },
        ent
      );
    });

    const packaged = applyShowcaseLimit(items, ent);

    return NextResponse.json({
      items: packaged.items,
      hiddenByPlan: packaged.totalHidden,
      generatedAt: new Date().toISOString(),
      order,
    });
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