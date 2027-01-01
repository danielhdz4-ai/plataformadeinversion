import { resolveListingPropertyKind } from "@/lib/listing/display-title";
import { resolveDisplayGrossRoiPct } from "@/lib/listing/gross-roi";
import { resolveRentEstMonthly } from "@/lib/listing/rent-est";
import { fetchOfficialMarketForPostal } from "@/lib/listing/official-market-query";
import { fetchNotaryForListing } from "@/lib/notariado/resolve-notary";
import { entitlementsFor, redactSourceUrl } from "@/lib/platform/entitlements";
import { getRequestPlanContext } from "@/lib/platform/plan-context";
import { getCatalogDb } from "@/lib/supabase/request-client";
import { NextResponse } from "next/server";
import { publicDbError } from "@/lib/ops/db-api-errors";
import { shouldFilterFeedByListable } from "@/lib/listing/listable-column-ready";
import { getListingPublicViewForFicha } from "@/lib/listing/get-listing-public-view";
import { showcaseRowToListingRecord } from "@/lib/listing/showcase-parity";
import {
  displayDiscountFromShowcaseRow,
  displayRoiFromShowcaseRow,
  impliedDiscountFromValuation,
} from "@/lib/listing/showcase-surface-policy";
import type { FeedShowcaseRow } from "@/lib/opportunities/feed-showcase-row";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const { planId, user, isAdmin } = await getRequestPlanContext();
  const ent = entitlementsFor(isAdmin ? "plus" : planId, { loggedIn: Boolean(user) });
  const supabase = getCatalogDb();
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
    console.warn("[api/listings/id] select error", id, error.message);
    return NextResponse.json(
      { error: publicDbError("api/listings/id", error.message, { userMessage: "No encontramos esta vivienda." }) },
      { status: 404 }
    );
  }

  const status = String((data as { status?: string }).status ?? "active");
  if (status !== "active" && status !== "demo") {
    return NextResponse.json(
      { error: "Inmueble no disponible.", code: "NOT_ACTIVE" },
      { status: 404 }
    );
  }

  const listableFilterActive = await shouldFilterFeedByListable();
  const listable = (data as { is_listable?: boolean }).is_listable;
  // Scan/mapa: cualquier venta activa con ficha; el gate `is_listable` aplica al feed público anónimo.
  if (listableFilterActive && listable === false && !isAdmin && !user) {
    return NextResponse.json(
      { error: "Inmueble no disponible en el catálogo público.", code: "NOT_LISTABLE" },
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

  if (!ent.canViewFullListing) {
    return NextResponse.json({
      id,
      title: (data as { title?: string }).title,
      property_kind: (data as { property_kind?: string | null }).property_kind ?? null,
      price: (data as { price?: number }).price,
      city: (data as { city?: string }).city,
      postal_code: (data as { postal_code?: string }).postal_code,
      sqm: (data as { sqm?: number }).sqm,
      bedrooms: (data as { bedrooms?: number }).bedrooms,
      bathrooms: (data as { bathrooms?: number }).bathrooms,
      thumbnail_url: (data as { thumbnail_url?: string }).thumbnail_url,
      source_portal: (data as { source_portal?: string }).source_portal,
      source_url: "",
      investment: investment
        ? {
            rent_est: investment.rent_est,
            roi_gross: investment.roi_gross,
            rent_confidence: investment.rent_confidence,
            comparables_count: 0,
          }
        : null,
      premiumRequired: true,
    });
  }

  const title = (data as { title?: string | null }).title ?? null;
  const property_kind = resolveListingPropertyKind(
    (data as { property_kind?: string | null }).property_kind ?? null,
    title
  );

  // Paridad con la tarjeta: si el id está en feed_showcase, la ficha usa la MISMA fila
  // y la misma getListingPublicView que el escaparate (score, descuento, ROI, renta idénticos).
  const { data: showcaseRow } = await supabase
    .from("feed_showcase")
    .select(
      "listing_id, verified, score, engine_score, discount_pct, valuation_mid, roi_gross, rent_est, rent_confidence, comparables_count, data_confidence, score_version, needs_review, title, price, sqm, city, postal_code, source_portal, source_url, thumbnail_url, bedrooms, bathrooms, scraped_at, property_kind, price_drop_pct, price_previous, lng, lat"
    )
    .eq("listing_id", id)
    .maybeSingle();

  const listingForView = showcaseRow
    ? showcaseRowToListingRecord(showcaseRow as Record<string, unknown>)
    : (data as Record<string, unknown>);

  const canonical = getListingPublicViewForFicha(
    listingForView,
    undefined,
    { comps: [], notary, official: official ?? [] }
  );

  // Paridad G12 (feed_showcase ↔ ficha): si la fila está en el escaparate, sus valores
  // precalculados son la fuente de verdad de score/descuento/ROI/renta.
  const showcaseAsFeed = showcaseRow as FeedShowcaseRow | null;
  const listingPrice = Number((data as { price: number }).price);
  const showcaseParity = showcaseAsFeed
    ? {
        score: showcaseAsFeed.score != null ? Number(showcaseAsFeed.score) : null,
        discountPct:
          impliedDiscountFromValuation(
            listingPrice,
            showcaseAsFeed.valuation_mid != null ? Number(showcaseAsFeed.valuation_mid) : NaN
          ) ?? displayDiscountFromShowcaseRow(showcaseAsFeed),
        roi: displayRoiFromShowcaseRow(showcaseAsFeed),
        rentEst: showcaseAsFeed.rent_est != null ? Number(showcaseAsFeed.rent_est) : null,
        valuationMid:
          showcaseAsFeed.valuation_mid != null ? Number(showcaseAsFeed.valuation_mid) : null,
      }
    : null;

  const publicView = {
    score: showcaseParity?.score ?? canonical?.view.score ?? null,
    roi: showcaseParity?.roi ?? canonical?.view.roi ?? null,
    rentEst: showcaseParity?.rentEst ?? canonical?.view.rentEst ?? null,
    discountPct: showcaseParity?.discountPct ?? canonical?.view.discountPct ?? null,
    valuationMid: showcaseParity?.valuationMid ?? canonical?.view.valuationMid ?? null,
    discountVerified: canonical?.view.discountVerified ?? false,
    engineVersion: canonical?.view.engineVersion ?? null,
    dataConfidence: canonical?.view.dataConfidence ?? null,
    opportunity: canonical?.fichaOpportunity ?? null,
  };
  if (publicView.valuationMid != null && Number.isFinite(listingPrice)) {
    const implied = impliedDiscountFromValuation(listingPrice, publicView.valuationMid);
    if (implied != null) publicView.discountPct = implied;
  }

  const payload = {
    ...data,
    property_kind,
    investment,
    enrichment: enrich,
    notary,
    officialMarket: official,
    publicView,
    opportunity_score: publicView.score,
    opportunity_discount_pct: publicView.discountPct,
    opportunity_valuation_mid: publicView.valuationMid,
  };
  return NextResponse.json(
    redactSourceUrl(payload as { source_url?: string | null }, ent)
  );
}
