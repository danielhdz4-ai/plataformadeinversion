import { cleanListingTitle } from "@/lib/listing/display-title";
import { resolveListingSqm } from "@/lib/listing/resolve-sqm";
import { resolveDisplayGrossRoiPct } from "@/lib/listing/gross-roi";
import { resolveRentEstMonthly } from "@/lib/listing/rent-est";
import { interleaveByPortal } from "@/lib/map/balance-listings-by-portal";
import { cpStockBaseRadiusM } from "@/lib/map/cp-priority";
import { ZONE_STOCK_TARGET } from "@/lib/map/cp-zone-stock";
import {
  cpMapRowHydrated,
  queryListingsForCpZone,
} from "@/lib/map/query-listings-for-cp";
import { ensureCpStockIngest } from "@/lib/scrape/ensure-cp-stock.server";
import { listingWithinFreshWindow } from "@/lib/listing/opportunity-qualify";
import { geocodeSpainPostalOnly, geocodeSpainQuery } from "@/lib/map/geocode-spain";
import { portalsForCpLiveImport } from "@/lib/scrape/cp-live-portals";
import { refreshPostalCodeLive } from "@/lib/scrape/scrape-postal-code.server";
import { fetchListingRowsInChunks } from "@/lib/supabase/fetch-in-chunks";
import { requireAppUserPrivileged } from "@/lib/supabase/request-client";
import { after, NextRequest, NextResponse } from "next/server";
import { publicDbError } from "@/lib/ops/db-api-errors";
import { allowZoneBackgroundIngest } from "@/lib/ops/zone-live-ingest";
import { cpLastScrapeHours, coldZoneHours } from "@/lib/opportunities/cp-freshness.server";

/** Importación en vivo por CP (España) — puede tardar varios minutos. */
export const maxDuration = 300;

export async function GET(req: NextRequest) {
  const auth = await requireAppUserPrivileged();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error, code: "AUTH" }, { status: auth.status });
  }

  const cp = req.nextUrl.searchParams.get("cp")?.trim() ?? "";
  if (!/^(0[1-9]\d{3}|[1-4]\d{4}|5[0-2]\d{3})$/.test(cp)) {
    return NextResponse.json({ error: "CP inválido", code: "VALIDATION" }, { status: 400 });
  }

  const live = req.nextUrl.searchParams.get("live") !== "0";
  const waitForScrape = req.nextUrl.searchParams.get("wait") === "1";
  const maxRows = Number(req.nextUrl.searchParams.get("max") ?? "800");
  const radiusM = Number(
    req.nextUrl.searchParams.get("radiusM") ?? String(cpStockBaseRadiusM(cp))
  );

  const mapStockTarget = Math.min(
    ZONE_STOCK_TARGET,
    Math.max(40, Number(process.env.MAP_CP_STOCK_TARGET ?? "50"))
  );

  const [center, ageHours] = await Promise.all([
    geocodeSpainPostalOnly(cp).then(async (hit) => hit ?? (await geocodeSpainQuery(cp))[0] ?? null),
    live ? cpLastScrapeHours(cp, auth.supabase) : Promise.resolve(null),
  ]);
  if (!center) {
    return NextResponse.json({ error: "No se pudo geolocalizar el CP", code: "GEOCODE" }, { status: 404 });
  }

  let scrapeMeta: Awaited<ReturnType<typeof refreshPostalCodeLive>> | null = null;
  let refreshStarted = false;
  const staleZone =
    live &&
    (ageHours == null || ageHours >= coldZoneHours());

  if (live && waitForScrape) {
    try {
      const portals = portalsForCpLiveImport();
      scrapeMeta = await refreshPostalCodeLive(cp, { portals, force: true });
      if (scrapeMeta.error && !scrapeMeta.ok) {
        return NextResponse.json(
          { error: scrapeMeta.error, code: "SCRAPE", postalCode: cp },
          { status: 502 }
        );
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      return NextResponse.json(
        {
          error: publicDbError("api/map/listings-by-cp/scrape", msg, {
            userMessage: "No pudimos buscar nuevas viviendas en este momento. Vuelve en unos minutos.",
          }),
          code: "SCRAPE",
          postalCode: cp,
        },
        { status: 502 }
      );
    }
  }

  const supabase = auth.supabase;

  const { rows: zoneRows, usedRadius, dbError } = await queryListingsForCpZone(supabase, {
    cp,
    lng: center.lng,
    lat: center.lat,
    radiusM,
    maxRows,
    stockTarget: mapStockTarget,
    maxRadiusSteps: Number(process.env.MAP_CP_MAX_RADIUS_STEPS ?? "2"),
  });
  if (dbError) {
    if (/listings_for_postal_code|function/i.test(dbError)) {
      return NextResponse.json(
        { error: "Esta zona aún no está habilitada. Prueba con otro código postal.", code: "MIGRATION" },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: publicDbError("api/map/listings-by-cp", dbError), code: "DB" },
      { status: 500 }
    );
  }
  const merged = new Map(zoneRows.map((r) => [r.id, r]));

  if (
    live &&
    !waitForScrape &&
    allowZoneBackgroundIngest({ staleZone, totalInZone: merged.size })
  ) {
    refreshStarted = true;
    after(async () => {
      try {
        await ensureCpStockIngest(cp, { forceScrape: true });
      } catch (e) {
        console.error("cp stock ensure", cp, e);
      }
    });
  }

  const maxAgeDays = Math.min(90, Math.max(1, Number(req.nextUrl.searchParams.get("maxAgeDays") ?? "14")));
  let rows = [...merged.values()].slice(0, maxRows);
  const hydratedRpc = rows.length > 0 && cpMapRowHydrated(rows[0]!);
  const ids = rows.map((r) => r.id);

  type MetaRow = {
    id: string;
    title: string | null;
    property_kind?: string | null;
    source_url: string | null;
    city: string | null;
    thumbnail_url: string | null;
    bedrooms: number | null;
    bathrooms: number | null;
    sqm: number | null;
    scraped_at: string | null;
    listing_investment:
      | {
          rent_est: number | null;
          rent_confidence: string | null;
          comparables_count: number | null;
        }
      | {
          rent_est: number | null;
          rent_confidence: string | null;
          comparables_count: number | null;
        }[]
      | null;
  };

  let meta: MetaRow[] = [];
  const metaMap = new Map<string, MetaRow>();
  if (!hydratedRpc && ids.length > 0) {
    meta = await fetchListingRowsInChunks<MetaRow>(
      supabase,
      "listings",
      "id, title, property_kind, source_url, city, thumbnail_url, bedrooms, bathrooms, sqm, scraped_at, listing_investment(rent_est, rent_confidence, comparables_count)",
      ids
    );
    for (const m of meta) metaMap.set(m.id, m);
  }

  rows = rows.filter((row) => {
    const scrapedAt = cpMapRowHydrated(row)
      ? row.scraped_at
      : metaMap.get(row.id)?.scraped_at ?? null;
    return listingWithinFreshWindow(scrapedAt, maxAgeDays);
  });

  const features = rows.map((row) => {
  const hydrated = cpMapRowHydrated(row);
    const m = hydrated ? null : metaMap.get(row.id);
    const inv = m?.listing_investment;
    const invRow = Array.isArray(inv) ? inv[0] : inv;
    const rentRaw = hydrated
      ? row.rent_est != null
        ? Number(row.rent_est)
        : null
      : invRow?.rent_est != null
        ? Number(invRow.rent_est)
        : null;
    const rent = resolveRentEstMonthly(row.price, rentRaw);
    const roi = resolveDisplayGrossRoiPct(row.price, rent, row.roi_gross, {
      rent_confidence: row.rent_confidence ?? invRow?.rent_confidence ?? null,
      comparables_count: hydrated
        ? row.comparables_count ?? null
        : invRow?.comparables_count ?? null,
    });
    const titleSrc = hydrated ? row.title : m?.title ?? null;
    const kindSrc = hydrated ? row.property_kind : m?.property_kind ?? null;
    return {
      id: row.id,
      lng: row.lng,
      lat: row.lat,
      roi,
      price: row.price,
      geocodeQuality: row.geocode_quality,
      rentConfidence: row.rent_confidence ?? invRow?.rent_confidence ?? null,
      source: row.source_portal,
      postalCode: row.postal_code,
      title: cleanListingTitle(titleSrc, kindSrc),
      sourceUrl: hydrated ? row.source_url : m?.source_url ?? null,
      city: hydrated ? row.city : m?.city ?? null,
      thumbnailUrl: hydrated ? row.thumbnail_url : m?.thumbnail_url ?? null,
      bedrooms: hydrated ? row.bedrooms : m?.bedrooms ?? null,
      bathrooms: hydrated ? row.bathrooms : m?.bathrooms ?? null,
      sqm: resolveListingSqm(hydrated ? row.sqm ?? null : m?.sqm ?? null, titleSrc),
      rentEst: rent,
      scrapedAt: hydrated ? row.scraped_at : m?.scraped_at ?? null,
    };
  });

  const byPortal: Record<string, number> = {};
  for (const f of features) {
    const k = f.source ?? "unknown";
    byPortal[k] = (byPortal[k] ?? 0) + 1;
  }

  const response = NextResponse.json({
    postalCode: cp,
    center: { lat: center.lat, lng: center.lng },
    liveImport: live && waitForScrape,
    refreshStarted,
    scrape: scrapeMeta,
    total: rows.length,
    totalInZone: rows.length,
    maxAgeDays,
    radiusM: usedRadius,
    stockTarget: ZONE_STOCK_TARGET,
    stockSatisfied: merged.size >= ZONE_STOCK_TARGET,
    byPortal,
    features: interleaveByPortal(features, (f) => f.source),
  });
  if (!live && !waitForScrape) {
    response.headers.set("Cache-Control", "private, max-age=30, stale-while-revalidate=120");
  }
  return response;
}
