import { parseCensusRpcRow } from "@/lib/listing/census-types";
import { buildListingSummary } from "@/lib/listing/build-summary";
import { buildListingSummaryPreview } from "@/lib/listing/build-summary-preview";
import { resolveListingSqm } from "@/lib/listing/resolve-sqm";
import { resolveListingGrossRoiPct } from "@/lib/listing/gross-roi";
import { notaryRowForListingValuation } from "@/lib/listing/notary-valuation-scope";
import { fetchOfficialMarketForPostals } from "@/lib/listing/official-market-query";
import { fetchSerpaviForListings } from "@/lib/listing/serpavi-query";
import { fetchItpPctForCcaa } from "@/lib/listing/tax-itp";
import type { RentComparable } from "@/lib/listing/summary-types";
import { entitlementsFor } from "@/lib/platform/entitlements";
import { getRequestPlanContext } from "@/lib/platform/plan-context";
import { getDbClient } from "@/lib/supabase/request-client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const bodySchema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(60),
  mode: z.enum(["whole", "rooms"]).optional(),
  /** Sin RPC censal/comparables — métricas €/m² y notariado (lista Explorar). */
  light: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const parsed = bodySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Los datos solicitados no son válidos." }, { status: 400 });
  }

  const { planId, user, isAdmin } = await getRequestPlanContext();
  const ent = entitlementsFor(isAdmin ? "plus" : planId, { loggedIn: Boolean(user) });
  const supabase = await getDbClient();
  const ids = parsed.data.ids;
  const roomMode = parsed.data.mode === "rooms";
  const light = parsed.data.light === true;

  const previewOnly = !ent.canViewMarketAnalysis;
  if (previewOnly && !light) {
    return NextResponse.json(
      {
        premiumRequired: true,
        error: "Los análisis de mercado (valoración, comparables, notariado) están en planes Starter y Plus.",
        summaries: {},
      },
      { status: 402 }
    );
  }

  const { data: listings, error } = await supabase
    .from("listings")
    .select(
      `
      id, price, sqm, title, bedrooms, postal_code, city, ccaa,
      source_portal, source_url, scraped_at, price_drop_pct, price_previous,
      opportunity_score, opportunity_discount_pct, opportunity_valuation_mid,
      opportunity_computed_at, is_opportunity,
      opportunity_engine_version, opportunity_discount_verified,
      opportunity_needs_review, opportunity_data_confidence,
      listing_investment ( rent_est, roi_gross, rent_confidence, comparables_count ),
      listing_enrichment ( catastral_surface, year_built )
    `
    )
    .in("id", ids);

  if (error) {
    console.error("[api/listings/summary]", error.message);
    return NextResponse.json({ error: "No se pudieron cargar las viviendas." }, { status: 500 });
  }

  const postals = [...new Set((listings ?? []).map((l) => l.postal_code).filter(Boolean))] as string[];
  const notaryByPostal = new Map<string, Record<string, unknown>>();

  if (postals.length > 0) {
    const { data: notaryRows } = await supabase
      .from("notary_stats")
      .select("*")
      .in("postal_code", postals);
    for (const n of notaryRows ?? []) {
      const pc = n.postal_code as string;
      if (!notaryByPostal.has(pc)) notaryByPostal.set(pc, n);
    }
  }

  function notaryForListing(postal: string | null | undefined) {
    return notaryRowForListingValuation(postal, notaryByPostal);
  }

  const officialByPostal = await fetchOfficialMarketForPostals(
    supabase,
    (listings ?? []).map((l) => l.postal_code)
  );

  const serpaviById = await fetchSerpaviForListings(
    supabase,
    (listings ?? []).map((l) => ({
      id: l.id as string,
      city: (l.city as string | null) ?? null,
      postal_code: (l.postal_code as string | null) ?? null,
    }))
  );

  const comparablesById = new Map<string, RentComparable[]>();
  const censusById = new Map<string, ReturnType<typeof parseCensusRpcRow>>();

  if (previewOnly) {
    const summaries: Record<string, ReturnType<typeof buildListingSummaryPreview>> = {};
    for (const row of listings ?? []) {
      const inv = Array.isArray(row.listing_investment)
        ? row.listing_investment[0]
        : row.listing_investment;
      summaries[row.id] = buildListingSummaryPreview({
        id: row.id,
        price: Number(row.price),
        sqm: resolveListingSqm(row.sqm != null ? Number(row.sqm) : null, row.title as string | null),
        title: row.title as string | null,
        postal_code: row.postal_code as string | null,
        source_portal: row.source_portal as string | null,
        source_url: row.source_url as string | null,
        scraped_at: row.scraped_at as string | null,
        listing_investment: inv
          ? {
              rent_est: inv.rent_est != null ? Number(inv.rent_est) : null,
              roi_gross: inv.roi_gross != null ? Number(inv.roi_gross) : null,
              rent_confidence: inv.rent_confidence as string | null,
              comparables_count: Number(inv.comparables_count ?? 0),
            }
          : null,
      });
    }
    return NextResponse.json({ summaries, preview: true });
  }

  if (!light) {
    await Promise.all(
      ids.map(async (id) => {
        const { data: censusRows, error: censusErr } = await supabase.rpc("census_for_listing", {
          p_listing_id: id,
        });
        if (censusErr) return;
        const censusRow = Array.isArray(censusRows) ? censusRows[0] : censusRows;
        if (censusRow) {
          censusById.set(id, parseCensusRpcRow(censusRow as Record<string, unknown>));
        }
      })
    );

    await Promise.all(
      ids.map(async (id) => {
        const { data: comps, error: compErr } = await supabase.rpc("rent_comparables_near", {
          p_listing_id: id,
          max_m: roomMode ? 2500 : 1200,
          lim: roomMode ? 24 : 10,
        });
        if (compErr || !comps) {
          comparablesById.set(id, []);
          return;
        }
        comparablesById.set(
          id,
          (comps as Record<string, unknown>[]).map((c) => ({
            id: c.id as string,
            title: (c.title as string) ?? null,
            price: Number(c.price),
            sqm: c.sqm != null ? Number(c.sqm) : null,
            bedrooms: c.bedrooms != null ? Number(c.bedrooms) : null,
            distanceM: Number(c.distance_m),
          }))
        );
      })
    );
  }

  const summaries: Record<string, ReturnType<typeof buildListingSummary>> = {};
  const { isRoomRentComparable, estimateRoomRentMonthly } = await import(
    "@/lib/listing/room-rent"
  );

  for (const row of listings ?? []) {
    const inv = Array.isArray(row.listing_investment)
      ? row.listing_investment[0]
      : row.listing_investment;
    const itpPct = await fetchItpPctForCcaa(supabase, row.ccaa as string | null);
    const allComps = comparablesById.get(row.id) ?? [];
    const summary = buildListingSummary(
      {
        id: row.id,
        price: Number(row.price),
        sqm: resolveListingSqm(
          row.sqm != null ? Number(row.sqm) : null,
          row.title as string | null
        ),
        postal_code: row.postal_code,
        ccaa: row.ccaa as string | null,
        listing_investment: inv
          ? {
              rent_est: inv.rent_est != null ? Number(inv.rent_est) : null,
              roi_gross: inv.roi_gross != null ? Number(inv.roi_gross) : null,
              rent_confidence: inv.rent_confidence as string | null,
              comparables_count: Number(inv.comparables_count ?? 0),
            }
          : null,
      },
      roomMode ? allComps.filter((c) => !isRoomRentComparable(c)).slice(0, 5) : allComps.slice(0, 5),
      notaryForListing(row.postal_code as string | null),
      row.postal_code ? officialByPostal.get(row.postal_code) ?? [] : [],
      itpPct,
      censusById.get(row.id) ?? null,
      (() => {
        const enr = (row as { listing_enrichment?: unknown }).listing_enrichment;
        const e = Array.isArray(enr)
          ? (enr[0] as { catastral_surface?: number | null; year_built?: number | null })
          : (enr as { catastral_surface?: number | null; year_built?: number | null } | null);
        const s = e?.catastral_surface;
        return s != null && Number(s) > 0 ? Number(s) : null;
      })(),
      serpaviById.get(row.id as string) ?? null
    );

    {
      const enr = (row as { listing_enrichment?: unknown }).listing_enrichment;
      const e = Array.isArray(enr)
        ? (enr[0] as { year_built?: number | null })
        : (enr as { year_built?: number | null } | null);
      const yb = e?.year_built != null ? Number(e.year_built) : null;
      summary.catastralYearBuilt = yb != null && yb > 1800 && yb <= 2030 ? yb : null;
    }

    if (roomMode) {
      const roomComps = allComps.filter(isRoomRentComparable).slice(0, 16);
      const compIds = roomComps.map((c) => c.id);
      const meta = new Map<string, { thumbnail_url?: string; source_url?: string }>();
      if (compIds.length > 0) {
        const { data: metaRows } = await supabase
          .from("listings")
          .select("id, thumbnail_url, source_url")
          .in("id", compIds);
        for (const m of metaRows ?? []) {
          meta.set(m.id as string, m as { thumbnail_url?: string; source_url?: string });
        }
      }
      const beds = row.bedrooms != null ? Number(row.bedrooms) : 2;
      const est = estimateRoomRentMonthly(roomComps, beds);
      summary.roomRent = {
        comparables: roomComps.map((c) => ({
          ...c,
          thumbnailUrl: meta.get(c.id)?.thumbnail_url ?? null,
          sourceUrl: meta.get(c.id)?.source_url ?? null,
        })),
        estimatePerRoom: est.perRoom,
        conservativePerRoom: est.conservativePerRoom,
        totalEstimateMonthly: est.total,
        bedrooms: beds,
      };
      if (est.total != null && est.total > 0) {
        const price = Number(row.price);
        summary.roi.rentEstMonthly = est.total;
        summary.roi.grossRoiPct = resolveListingGrossRoiPct(price, est.total, null);
        summary.roi.comparablesCount = roomComps.length;
        summary.roi.rentConfidence =
          roomComps.length >= 8 ? "alta" : roomComps.length >= 3 ? "media" : "baja";
      }
    }

    summaries[row.id] = summary;
  }

  // Bajadas de precio verificadas: primero las precalculadas en el ranking diario;
  // si aún no existen, se consulta el histórico en vivo.
  const missing = [];
  for (const listing of listings ?? []) {
    const s = summaries[listing.id];
    if (!s) continue;
    const pre = listing as { price_drop_pct?: number | null; price_previous?: number | null };
    if (pre?.price_drop_pct != null && Number(pre.price_drop_pct) > 0 && pre?.price_previous != null) {
      s.priceDrop = {
        from: Number(pre.price_previous),
        to: Number(listing.price),
        pct: Math.round(Number(pre.price_drop_pct) * 10) / 10,
        at: null,
      };
    } else {
      missing.push(listing.id);
    }
  }
  if (missing.length) {
    try {
      const { data: drops, error: dropErr } = await supabase.rpc("listing_price_drops", {
        p_listing_ids: missing.slice(0, 200),
      });
      if (!dropErr) {
        for (const d of drops ?? []) {
          const s = summaries[d.listing_id];
          if (!s || s.priceDrop) continue;
          const pct = Number(d.dropped_pct);
          if (!Number.isFinite(pct) || pct <= 0) continue;
          s.priceDrop = {
            from: Number(d.price_previous),
            to: Number(d.price_current),
            pct: Math.round(pct * 10) / 10,
            at: d.previous_at,
          };
        }
      }
    } catch {
      // Sin tabla de historial: la app funciona igual, solo no muestra bajadas.
    }
  }

  return NextResponse.json({ summaries });
}
