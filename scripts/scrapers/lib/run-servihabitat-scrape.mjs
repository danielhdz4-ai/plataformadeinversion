import { dryRun, getSupabase, maxListings } from "./env.mjs";
import { provinceMatchesPostal } from "./cp-province.mjs";
import { recordListingPrice } from "./listing-price-history.mjs";
import {
  extractServihabitatIds,
  parseServihabitatDetail,
  servihabitatProvinciaSlug,
  servihabitatSections,
} from "./servihabitat-api.mjs";

const PORTAL = "servihabitat";
const BASE = "https://www.servihabitat.com";
const HEADERS = {
  accept: "text/html,application/xhtml+xml",
  "accept-language": "es-ES,es;q=0.9",
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
};

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function normalizeCp(v) {
  const s = String(v ?? "").replace(/\D/g, "").slice(0, 5);
  return s.length === 5 ? s : null;
}

function nearAnchor(lat, lon, anchor, maxKm) {
  if (!anchor) return true;
  if (lat == null || lon == null) return false;
  const dLat = ((lat - anchor.lat) * Math.PI) / 180;
  const dLng = ((lon - anchor.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((anchor.lat * Math.PI) / 180) * Math.cos((lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) <= maxKm;
}

async function fetchText(url) {
  const res = await fetch(url, { headers: HEADERS, redirect: "follow" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

/**
 * Ingesta de viviendas en venta de Servihabitat.
 * options: { postalCodeTarget, anchor, citySlug, maxSections, maxDetail }
 */
export async function runServihabitatSale(options = {}) {
  const postalCodeTarget = normalizeCp(options.postalCodeTarget);
  const anchor = options.anchor ?? null;
  const cpRadiusKm = Number(process.env.SCAN_CP_PORTAL_RADIUS_KM ?? "18");
  const supabase = getSupabase();
  const { data: run, error: runErr } = await supabase
    .from("scrape_runs")
    .insert({ source: PORTAL, city_slug: options.citySlug ?? "espana", status: "running" })
    .select("id")
    .single();
  if (runErr) throw runErr;

  let sections_used = 0;
  let seen = 0;
  let inserted = 0;
  const errors = [];

  const finishRun = async (status, extra = {}) => {
    await supabase
      .from("scrape_runs")
      .update({
        status,
        finished_at: new Date().toISOString(),
        listings_inserted: inserted,
        error_message: extra.error_message ?? null,
        notes: JSON.stringify({
          seen,
          sections: sections_used,
          errors: errors.slice(0, 8),
          ...extra.notes,
        }),
      })
      .eq("id", run.id);
  };

  const limit = postalCodeTarget
    ? Number(process.env.SCAN_SERVIHABITAT_CP_LIMIT ?? "80")
    : maxListings();
  const maxSections = Number(options.maxSections ?? process.env.SERVIHABITAT_MAX_SECTIONS ?? "6");
  const pauseMs = Number(process.env.SERVIHABITAT_PAUSE_MS ?? "250");

  const citySlug = options.citySlug ?? process.env.SERVIHABITAT_CITY ?? "madrid";
  const provincia = servihabitatProvinciaSlug(citySlug);
  const sections = await servihabitatSections(provincia);

  try {
  for (const section of sections) {
    if (inserted >= limit || sections_used >= maxSections) break;
    let html;
    try {
      html = await fetchText(BASE + section);
    } catch (e) {
      errors.push(`${section}: ${e instanceof Error ? e.message : String(e)}`);
      continue;
    }
    sections_used++;
    const ids = extractServihabitatIds(html);
    seen += ids.length;

    for (const { id, path } of ids) {
      if (inserted >= limit) break;
      const sourceUrl = `${BASE}${path}`;
      let row = null;
      try {
        const detail = await fetchText(sourceUrl);
        row = await parseServihabitatDetail(detail, sourceUrl, id);
      } catch (e) {
        errors.push(`${id}: ${e instanceof Error ? e.message : String(e)}`);
        continue;
      }
      if (!row) continue;
      if (postalCodeTarget && row.postalCode !== postalCodeTarget) continue;
      if (postalCodeTarget) {
        const cpProv = provinceMatchesPostal(row.ccaa ?? "", postalCodeTarget);
        if (!cpProv) continue;
      }
      if (postalCodeTarget && anchor && !nearAnchor(row.lat, row.lon, anchor, cpRadiusKm)) continue;

      const payload = {
        source_portal: PORTAL,
        source_external_id: row.externalId,
        operation: "sale",
        title: row.title.slice(0, 200),
        price: row.price,
        sqm: row.sqm,
        bedrooms: row.bedrooms,
        bathrooms: row.bathrooms,
        city: row.city ?? row.ccaa,
        ccaa: row.ccaa,
        source_url: row.sourceUrl,
        thumbnail_url: row.thumbnail,
        status: "active",
        postal_code: row.postalCode,
        scraped_at: new Date().toISOString(),
        last_seen_at: new Date().toISOString(),
      };

      if (dryRun()) {
        inserted++;
        if (inserted <= 3) console.log("[dry]", payload.source_external_id, payload.price, payload.city);
        continue;
      }

      const { data: upserted, error } = await supabase
        .from("listings")
        .upsert(payload, { onConflict: "source_portal,source_external_id" })
        .select("id")
        .maybeSingle();
      if (error) {
        errors.push(`${id}: upsert ${error.message}`);
        continue;
      }
      if (upserted?.id) {
        if (row.lat != null && row.lon != null) {
          await supabase.rpc("patch_listing_geom", {
            listing_id: upserted.id,
            lon: row.lon,
            lat: row.lat,
          });
        }
        await recordListingPrice(upserted.id, row.price);
        inserted++;
      }
      await sleep(pauseMs);
    }
    await sleep(pauseMs);
  }

  await finishRun("completed");
  return { ok: true, inserted, seen, sections: sections_used, errors: errors.slice(0, 8) };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await finishRun("failed", { error_message: msg });
    throw e;
  }
}
