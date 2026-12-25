import { loadNationalChollosFeed } from "@/lib/chollos/chollos-feed.server";
import {
  isListableColumnReady,
  shouldFilterFeedByListable,
} from "@/lib/listing/listable-column-ready";
import {
  CHOLLOS_PRICE_MAX_CEILING,
  CHOLLOS_PRICE_MAX_DEFAULT,
  CHOLLOS_PRICE_MIN_DEFAULT,
  type CholloStrategy,
} from "@/lib/chollos/chollos-qualify";
import {
  cardMatchesServerFeedFilters,
  emptyFeedMessageForFilters,
  feedFiltersFromParams,
  hasServerFeedFilters,
} from "@/lib/listing/feed-filters-server";
import {
  dbErrorFromUnknown,
  isLikelyUnreachable,
  publicDbError,
  unreachableSupabasePayload,
} from "@/lib/ops/db-api-errors";
import { probeSupabase } from "@/lib/ops/verify-supabase";
import {
  applyShowcaseLimit,
  entitlementsFor,
  redactSourceUrl,
} from "@/lib/platform/entitlements";
import { getRequestPlanContext } from "@/lib/platform/plan-context";
import { getCatalogDb, requireAppUser } from "@/lib/supabase/request-client";
import { applyCdnCacheHeaders, cacheControlForCatalogFeed } from "@/lib/api/cdn-cache";
import { FEED_LIMIT_MAX, parseFeedLimitParam } from "@/lib/api/parse-feed-limit";
import { decodeOffsetCursor, encodeOffsetCursor } from "@/lib/api/offset-cursor";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function parseStrategy(raw: string | null): CholloStrategy {
  if (raw === "rent" || raw === "flip") return raw;
  return "any";
}

export async function GET(req: NextRequest) {
  const auth = await requireAppUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error, code: "AUTH" }, { status: auth.status });
  }

  const p = req.nextUrl.searchParams;
  const cp = p.get("cp")?.replace(/\D/g, "").slice(0, 5);
  const city = p.get("city")?.trim() || p.get("q")?.trim();
  const ccaa = p.get("ccaa")?.trim();
  const limitParsed = parseFeedLimitParam(p.get("limit"), { defaultLimit: 100, max: 100 });
  if (typeof limitParsed !== "number") {
    return NextResponse.json(
      { error: limitParsed.error, code: "BAD_REQUEST" },
      { status: 400 }
    );
  }
  const limit = limitParsed;
  const cursorRaw = p.get("cursor");
  let offset = Math.max(0, Number(p.get("offset") ?? 0));
  if (cursorRaw) {
    const decoded = decodeOffsetCursor(cursorRaw);
    if (typeof decoded !== "number") {
      return NextResponse.json(
        { error: decoded.error, code: "BAD_REQUEST" },
        { status: 400 }
      );
    }
    offset = decoded;
  }
  const priceMin = Math.max(
    CHOLLOS_PRICE_MIN_DEFAULT,
    Number(p.get("priceMin") ?? CHOLLOS_PRICE_MIN_DEFAULT)
  );
  const priceMax = Math.min(
    CHOLLOS_PRICE_MAX_CEILING,
    Math.max(
      priceMin,
      Number(p.get("priceMax") ?? p.get("pmax") ?? CHOLLOS_PRICE_MAX_DEFAULT)
    )
  );
  const serverFilters = feedFiltersFromParams(p);
  const serverFiltersActive = hasServerFeedFilters(serverFilters);
  const strategy = parseStrategy(p.get("strategy"));

  const supabase = getCatalogDb();

  try {
    const { planId, user, isAdmin } = await getRequestPlanContext();
    const ent = entitlementsFor(isAdmin ? "plus" : planId, { loggedIn: Boolean(user) });

    const withPins = p.get("pins") !== "0";
    const listableColumnReady = await isListableColumnReady();
    const listableFilterActive = await shouldFilterFeedByListable();

    const mergedFilters = {
      ...serverFilters,
      priceMin: serverFilters.priceMin ?? priceMin,
      priceMax: serverFilters.priceMax ?? priceMax,
    };

    const { items, totalQualified, hasMore, nextScanOffset } = await loadNationalChollosFeed(supabase, {
      limit: serverFiltersActive ? Math.min(FEED_LIMIT_MAX, limit * 4) : limit,
      offset,
      cp: cp?.length === 5 ? cp : undefined,
      city,
      ccaa,
      priceMin,
      priceMax,
      strategy,
      listableColumnReady: listableFilterActive,
    });

    const filterShape = (it: (typeof items)[number]) =>
      cardMatchesServerFeedFilters(
        {
          id: it.id,
          price: it.price,
          sqm: it.sqm,
          bedrooms: it.bedrooms,
          bathrooms: it.bathrooms,
          sourcePortal: it.sourcePortal,
          scrapedAt: it.scrapedAt,
          roi: it.roi,
          discountPct: it.discountPct,
          score: it.score,
        },
        mergedFilters
      );

    let qualified = items;
    let qualifiedTotal = totalQualified;
    if (serverFiltersActive) {
      qualified = items.filter(filterShape);
      qualifiedTotal = qualified.length;
      qualified = qualified.slice(0, limit);
    }

    const redacted = qualified.map((i) => redactSourceUrl(i, ent));
    if (withPins && redacted.length) {
      const pinIds = redacted.map((x) => x.id);
      const { data: pinRows } = await supabase.rpc("listings_pins_by_ids", { ids: pinIds });
      const pinById = new Map<string, { lng: number; lat: number }>();
      for (const pr of pinRows ?? []) {
        const row = pr as { id: string; lng: number; lat: number };
        if (row.lng != null && row.lat != null) pinById.set(row.id, { lng: row.lng, lat: row.lat });
      }
      for (const it of redacted) {
        const pin = pinById.get(it.id);
        it.lng = pin?.lng ?? null;
        it.lat = pin?.lat ?? null;
      }
    }
    const { items: slice, totalHidden } = applyShowcaseLimit(redacted, ent);

    const nextCursor = hasMore && nextScanOffset != null ? encodeOffsetCursor(nextScanOffset) : null;

    const res = NextResponse.json({
      items: slice,
      totalQualified: serverFiltersActive ? qualifiedTotal : totalQualified,
      listableColumnReady,
      listableFilterActive,
      offset,
      nextCursor,
      hasMore: Boolean(nextCursor ?? hasMore),
      source: cp ? "zone_national" : "national",
      cp: cp ?? null,
      strategy,
      priceMin,
      priceMax,
      preview: ent.previewMode,
      hiddenByPlan: totalHidden,
      ...(slice.length === 0 && serverFiltersActive
        ? { emptyFilterHint: emptyFeedMessageForFilters(mergedFilters) }
        : {}),
    });
    applyCdnCacheHeaders(res, cacheControlForCatalogFeed(req, ent.canViewSourcePortal), {
      varyCookie: true,
    });
    return res;
  } catch (e) {
    const message = dbErrorFromUnknown(e);
    if (isLikelyUnreachable(message)) {
      const probe = await probeSupabase();
      return NextResponse.json(unreachableSupabasePayload(probe), { status: 503 });
    }
    return NextResponse.json(
      { error: publicDbError("api/chollos", message), code: "DB" },
      { status: 500 }
    );
  }
}