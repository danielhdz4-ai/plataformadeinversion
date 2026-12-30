import { dryRun, getSupabase, maxListings } from "./env.mjs";
import { provinceMatchesPostal } from "./cp-province.mjs";
import { recordListingPrice } from "./listing-price-history.mjs";
import { ALTAMIRA_PROVINCE, mapAltamiraFicha, searchAltamira } from "./altamira-api.mjs";

const PORTAL = "altamira";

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

/**
 * Ingesta de viviendas en venta de Altamira Inmuebles (antigua cartera del banco).
 * options: { postalCodeTarget, anchor, citySlug, maxPages }
 */
export async function runAltamiraSale(options = {}) {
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
          pages: pagesUsed,
          provinceId,
          errors: errors.slice(0, 8),
          ...extra.notes,
        }),
      })
      .eq("id", run.id);
  };

  const limit = postalCodeTarget ? Number(process.env.SCAN_ALTAMIRA_CP_LIMIT ?? "120") : maxListings();
  const pageSize = Number(process.env.ALTAMIRA_PAGE_SIZE ?? "12");
  const maxPages = Number(options.maxPages ?? process.env.ALTAMIRA_MAX_PAGES ?? "12");

  let provinceId = options.provinceId ?? null;
  if (!provinceId && options.citySlug) provinceId = ALTAMIRA_PROVINCE[options.citySlug] ?? null;
  if (!provinceId && postalCodeTarget) {
    const { provinceIdForPostal } = await import("./cp-province.mjs").catch(() => ({}));
    if (provinceIdForPostal) provinceId = provinceIdForPostal(postalCodeTarget);
  }

  let seen = 0;
  let inserted = 0;
  let pagesUsed = 0;
  const errors = [];

  try {
  for (let pagina = 1; pagina <= maxPages; pagina++) {
    if (inserted >= limit) break;
    let result;
    try {
      result = await searchAltamira({ idProvincia: provinceId, pagina, limite: pageSize });
    } catch (e) {
      errors.push(`p${pagina}: ${e instanceof Error ? e.message : String(e)}`);
      break;
    }
    pagesUsed++;
    if (!result.fichas.length) break;
    seen += result.fichas.length;

    for (const ficha of result.fichas) {
      if (inserted >= limit) break;
      const row = mapAltamiraFicha(ficha);
      if (!row) continue;
      if (postalCodeTarget && row.postalCode !== postalCodeTarget) continue;
      if (postalCodeTarget && anchor && !nearAnchor(row.lat, row.lon, anchor, cpRadiusKm)) continue;

      if (dryRun()) {
        inserted++;
        if (inserted <= 3) console.log("[dry]", row.externalId, row.price, row.city, row.postalCode);
        continue;
      }

      const payload = {
        source_portal: PORTAL,
        source_external_id: row.externalId,
        operation: "sale",
        title: row.title,
        price: row.price,
        sqm: row.sqm,
        bedrooms: Number.isFinite(row.bedrooms) ? row.bedrooms : null,
        bathrooms: Number.isFinite(row.bathrooms) ? row.bathrooms : null,
        city: row.city ?? row.ccaa,
        ccaa: row.ccaa,
        source_url: row.sourceUrl,
        thumbnail_url: row.thumbnail,
        status: "active",
        postal_code: row.postalCode,
        scraped_at: new Date().toISOString(),
        last_seen_at: new Date().toISOString(),
      };

      const { data: upserted, error } = await supabase
        .from("listings")
        .upsert(payload, { onConflict: "source_portal,source_external_id" })
        .select("id")
        .maybeSingle();
      if (error) {
        errors.push(`${row.externalId}: ${error.message}`);
        continue;
      }
      if (upserted?.id) {
        if (row.lat != null && row.lon != null) {
          await supabase.rpc("patch_listing_geom", { listing_id: upserted.id, lon: row.lon, lat: row.lat });
        }
        await recordListingPrice(upserted.id, row.previousPrice ?? null);
        await recordListingPrice(upserted.id, row.price);
        inserted++;
      }
    }
    await sleep(Number(process.env.ALTAMIRA_PAUSE_MS ?? "400"));
    if (pagina * pageSize >= result.total) break;
  }

  await finishRun("completed");
  return { ok: true, inserted, seen, pages: pagesUsed, provinceId, errors: errors.slice(0, 8) };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await finishRun("failed", { error_message: msg });
    throw e;
  }
}
