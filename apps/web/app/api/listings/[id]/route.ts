import { resolveDisplayGrossRoiPct } from "@/lib/listing/gross-roi";
import { resolveRentEstMonthly } from "@/lib/listing/rent-est";
import { fetchOfficialMarketForPostal } from "@/lib/listing/official-market-query";
import { fetchNotaryForListing } from "@/lib/notariado/resolve-notary";
import { entitlementsFor, redactSourceUrl } from "@/lib/platform/entitlements";
import { getRequestPlanContext } from "@/lib/platform/plan-context";
import { getDbClient } from "@/lib/supabase/request-client";
import { NextResponse } from "next/server";
import { publicDbError } from "@/lib/ops/db-api-errors";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const { planId, user, isAdmin } = await getRequestPlanContext();
  const ent = entitlementsFor(isAdmin ? "plus" : planId, { loggedIn: Boolean(user) });
  const supabase = await getDbClient();
  const { data, error } = await supabase
    .from("listings")
    .select(
      `
      *,
      listing_investment ( rent_est, roi_gross, rent_confidence, comparables_count ),
      listing_enrichment ( rc, catastral_surface, year_built )
    `
    )
    .eq("id", id)
    .single();

  if (error) {
    return NextResponse.json(
      { error: publicDbError("api/listings/id", error.message, { userMessage: "No encontramos esta vivienda." }) },
      { status: 404 }
    );
  }

  const inv = Array.isArray(data.listing_investment)
    ? data.listing_investment[0]
    : data.listing_investment;
  const enrich = Array.isArray(data.listing_enrichment)
    ? data.listing_enrichment[0]
    : data.listing_enrichment;

  const postal = (data as { postal_code?: string }).postal_code;
  const { row: notary } = await fetchNotaryForListing(supabase, postal ?? null);
  let official = null;
  official = postal ? await fetchOfficialMarketForPostal(supabase, postal) : [];

  const price = Number((data as { price?: number }).price);
  const rentResolved = resolveRentEstMonthly(price, inv?.rent_est ?? null);
  const investment = inv
    ? {
        ...inv,
        rent_est: rentResolved,
        roi_gross: resolveDisplayGrossRoiPct(
          price,
          rentResolved,
          inv.roi_gross != null ? Number(inv.roi_gross) : null,
          {
            rent_confidence: inv.rent_confidence as string | null,
            comparables_count: inv.comparables_count as number | null,
          }
        ),
      }
    : null;

  const payload = {
    ...data,
    investment,
    enrichment: enrich,
    notary,
    officialMarket: official,
  };
  if (!ent.canViewSourcePortal && payload && typeof payload === "object" && "source_url" in payload) {
    return NextResponse.json(redactSourceUrl(payload as { source_url?: string | null }, ent));
  }
  if (!ent.canViewFullListing) {
    return NextResponse.json(
      {
        id,
        title: (data as { title?: string }).title,
        price: (data as { price?: number }).price,
        city: (data as { city?: string }).city,
        postal_code: (data as { postal_code?: string }).postal_code,
        sqm: (data as { sqm?: number }).sqm,
        bedrooms: (data as { bedrooms?: number }).bedrooms,
        bathrooms: (data as { bathrooms?: number }).bathrooms,
        thumbnail_url: (data as { thumbnail_url?: string }).thumbnail_url,
        source_portal: (data as { source_portal?: string }).source_portal,
        premiumRequired: true,
        error: "Ficha completa disponible en planes Starter y Plus.",
      },
      { status: 402 }
    );
  }
  return NextResponse.json(payload);
}
