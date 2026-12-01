import { chromium } from "playwright";
import { dryRun, getSupabase, maxListings } from "./env.mjs";
import { geocodeSpain } from "./geocode-es.mjs";
import { kelifyLoginIfConfigured } from "./kelify-auth.mjs";
import {
  collectKelifyCards,
  discoverKelifySubListUrls,
  parseKelifyCardsFromHtml,
  sleep,
} from "./kelify-collect.mjs";
import { collectKelifyCardsViaFetch, fetchKelifyListHtml } from "./kelify-fetch-list.mjs";
import { fetchKelifyDetail } from "./kelify-parse-detail.mjs";
import { kelifyListingUrls } from "./kelify-urls.mjs";
import { getCityConfig } from "./spain-city.mjs";

const PORTAL = "kelify";

function parsePrice(text) {
  const m = text.match(/([\d.]+)\s*€/);
  if (!m) return null;
  return Number(m[1].replace(/\./g, ""));
}

function titleFromKelifyCard(card) {
  const t = (card.text ?? "").replace(/\s+/g, " ").trim();
  const beforePrice = t.split(/\d[\d.]*\s*€/)[0]?.trim();
  if (beforePrice && beforePrice.length >= 10 && beforePrice.length <= 140) {
    const cleaned = beforePrice.replace(/^\d+\s*\/\s*\d+\s*/, "").trim();
    if (cleaned.length >= 8) return cleaned;
  }
  const slug = card.href.split("/").pop()?.replace(/-[A-Za-z0-9]+$/, "").replace(/-/g, " ");
  return slug && slug.length > 3 ? slug : `Kelify ${card.propertyId}`;
}

import { nearAnchor, normalizeCp } from "./cp-utils.mjs";

export async function runKelifySale(citySlug, options = {}) {
  const postalCodeTarget = normalizeCp(options.postalCodeTarget);
  const cpAnchor = options.anchor ?? null;
  const cpRadiusKm = Number(process.env.SCAN_CP_PORTAL_RADIUS_KM ?? "18");
  const city = getCityConfig(citySlug);
  const supabase = getSupabase();
  const { data: run, error: runErr } = await supabase
    .from("scrape_runs")
    .insert({ source: PORTAL, city_slug: city.slug, status: "running" })
    .select("id")
    .single();
  if (runErr) throw runErr;

  const limit = maxListings();
  const scrollRounds = Number(process.env.KELIFY_SCROLL_ROUNDS ?? "45");

  try {
    const listUrls = new Set(kelifyListingUrls(city));
    const unique = [];
    const seen = new Set();

    const mergeFetched = (batch) => {
      for (const c of batch) {
        if (seen.has(c.propertyId)) continue;
        seen.add(c.propertyId);
        unique.push(c);
      }
    };

    mergeFetched(await collectKelifyCardsViaFetch(city, limit));

    const fetchBoost =
      unique.length < Math.min(limit, 80)
        ? Number(process.env.KELIFY_FETCH_PAGES ?? "12") + 10
        : 0;
    if (fetchBoost > 0) {
      const prevPages = process.env.KELIFY_FETCH_PAGES;
      process.env.KELIFY_FETCH_PAGES = String(fetchBoost);
      mergeFetched(await collectKelifyCardsViaFetch(city, limit));
      if (prevPages != null) process.env.KELIFY_FETCH_PAGES = prevPages;
      else delete process.env.KELIFY_FETCH_PAGES;
    }

    const usePlaywright = process.env.KELIFY_USE_PLAYWRIGHT !== "0";
    if (usePlaywright && unique.length < limit) {
      const browser = await chromium.launch({ headless: true });
      const page = await browser.newPage();
      try {
        await kelifyLoginIfConfigured(page);

        for (const startUrl of listUrls) {
          if (unique.length >= limit) break;
          try {
            await page.goto(startUrl, { waitUntil: "domcontentloaded", timeout: 120_000 });
            await page.waitForSelector("[data-property-card], a[href*='/venta/pisos/']", {
              timeout: 35_000,
            });
          } catch {
            continue;
          }
          await sleep(1200);
          for (const sub of await discoverKelifySubListUrls(page, city)) {
            listUrls.add(sub);
          }
          const batch = await collectKelifyCards(page, city, limit - unique.length, { scrollRounds });
          mergeFetched(batch);
        }

        for (const subUrl of listUrls) {
          if (unique.length >= limit) break;
          if (kelifyListingUrls(city).includes(subUrl)) continue;
          const subHtml = await fetchKelifyListHtml(subUrl);
          if (subHtml) {
            mergeFetched(parseKelifyCardsFromHtml(subHtml, city, limit - unique.length, seen));
          }
          if (unique.length >= limit) break;
          try {
            await page.goto(subUrl, { waitUntil: "domcontentloaded", timeout: 90_000 });
            await page.waitForSelector("[data-property-card]", { timeout: 25_000 });
          } catch {
            continue;
          }
          await sleep(800);
          const batch = await collectKelifyCards(page, city, limit - unique.length, {
            scrollRounds: Math.min(scrollRounds, 25),
          });
          mergeFetched(batch);
        }
      } finally {
        await browser.close();
      }
    }

    if (unique.length === 0) {
      const msg = `Kelify: sin tarjetas en ${city.slug} (fetch${usePlaywright ? "+pw" : ""})`;
      await supabase
        .from("scrape_runs")
        .update({
          status: "completed",
          finished_at: new Date().toISOString(),
          listings_inserted: 0,
          error_message: msg,
        })
        .eq("id", run.id);
      return { ok: false, portal: PORTAL, city: city.slug, cards: 0, inserted: 0, soft: true };
    }

    await supabase.from("kelify_crawl_runs").insert({
      city_slug: city.slug,
      list_url: [...listUrls][0] ?? null,
      cards_found: unique.length,
      upserted: 0,
      finished_at: null,
    });

    const centerLon = (city.bbox[0] + city.bbox[2]) / 2;
    const centerLat = (city.bbox[1] + city.bbox[3]) / 2;

    let inserted = 0;
    let lastUpsertError = null;
    async function upsertKelifyListing(payload) {
      let { data, error } = await supabase
        .from("listings")
        .upsert(payload, { onConflict: "source_portal,source_external_id" })
        .select("id")
        .maybeSingle();
      if (error?.message?.includes("kelify_hydrated")) {
        const { kelify_hydrated: _drop, ...rest } = payload;
        ({ data, error } = await supabase
          .from("listings")
          .upsert(rest, { onConflict: "source_portal,source_external_id" })
          .select("id")
          .maybeSingle());
      }
      return { data, error };
    }

    for (let i = 0; i < unique.length; i++) {
      const card = unique[i];
      const sourceUrl = card.href.startsWith("http") ? card.href : `https://kelify.com${card.href}`;
      let price = parsePrice(card.text);
      let title = titleFromKelifyCard(card);
      let sqm = null;
      let bedrooms = null;
      let bathrooms = null;
      let postalCode = null;
      let listingCity = city.name;
      let thumb = card.thumb;

      if (price == null || price < 5000) {
        const detail = await fetchKelifyDetail(sourceUrl);
        if (detail?.price) price = detail.price;
        if (detail?.title) title = detail.title;
        if (detail?.sqm) sqm = detail.sqm;
        if (detail?.bedrooms) bedrooms = detail.bedrooms;
        if (detail?.bathrooms) bathrooms = detail.bathrooms;
        if (detail?.postalCode) postalCode = detail.postalCode;
        if (detail?.city) listingCity = detail.city;
        if (detail?.thumbnailUrl) thumb = detail.thumbnailUrl;
        if (i > 0 && i % 3 === 0) await sleep(220);
      }
      if (price == null || price < 5000) continue;
      if (postalCodeTarget && !normalizeCp(postalCode)) {
        postalCode = postalCodeTarget;
      }
      let lon = centerLon + ((i % 7) - 3) * 0.002;
      let lat = centerLat + ((i % 5) - 2) * 0.002;
      let geocodeQuality = 4;
      const zoneHint = title.match(/Aguadulce|Roquetas|El Ejido|Níjar|Carboneras/i)?.[0];
      const geoQuery = zoneHint
        ? `${zoneHint}, Almería, España`
        : `${title}, ${city.name}, España`;
      const geo = await geocodeSpain(geoQuery);
      if (geo) {
        lon = geo.lon;
        lat = geo.lat;
        geocodeQuality = 3;
      }
      if (i > 0 && i % 4 === 0) await sleep(280);

      const anchorPt = cpAnchor
        ? { lat: cpAnchor.lat, lng: cpAnchor.lng ?? cpAnchor.lon }
        : null;
      if (postalCodeTarget && !nearAnchor(lat, lon, anchorPt, cpRadiusKm)) continue;
      if (postalCodeTarget) postalCode = postalCodeTarget;

      const payload = {
        source_portal: PORTAL,
        source_external_id: card.propertyId,
        operation: "sale",
        title: title.slice(0, 200),
        price,
        sqm,
        bedrooms,
        bathrooms,
        postal_code: postalCode,
        city: listingCity,
        ccaa: city.ccaa,
        source_url: sourceUrl,
        thumbnail_url: thumb?.startsWith("http")
          ? thumb
          : thumb
            ? `https://kelify.com${thumb}`
            : null,
        status: "active",
        geocode_quality: geocodeQuality,
        kelify_hydrated: false,
        scraped_at: new Date().toISOString(),
        last_seen_at: new Date().toISOString(),
      };

      if (dryRun()) {
        inserted++;
        continue;
      }

      const { data: upserted, error } = await upsertKelifyListing(payload);
      if (error) {
        lastUpsertError = error.message;
        continue;
      }
      inserted++;
      const listingId = upserted?.id;
      if (listingId) {
        await supabase.rpc("patch_listing_geom", { listing_id: listingId, lon, lat });
      }
    }

    const partialMsg =
      inserted === 0 && unique.length > 0
        ? lastUpsertError
          ? `Kelify: 0 upserts (${unique.length} tarjetas): ${lastUpsertError}`
          : `Kelify: 0 upserts con ${unique.length} tarjetas`
        : inserted < unique.length && lastUpsertError
          ? `partial: ${lastUpsertError}`
          : null;

    await supabase
      .from("scrape_runs")
      .update({
        status: "completed",
        finished_at: new Date().toISOString(),
        listings_inserted: inserted,
        error_message: partialMsg,
      })
      .eq("id", run.id);

    await supabase.from("coverage_regions").upsert(
      {
        slug: city.slug,
        name: city.name,
        tier: city.tier,
        last_scrape_at: new Date().toISOString(),
      },
      { onConflict: "slug" }
    );

    return {
      ok: inserted > 0,
      portal: PORTAL,
      city: city.slug,
      cards: unique.length,
      inserted,
      listUrls: listUrls.size,
      soft: inserted === 0,
    };
  } catch (e) {
    await supabase
      .from("scrape_runs")
      .update({
        status: "failed",
        finished_at: new Date().toISOString(),
        error_message: e instanceof Error ? e.message : String(e),
      })
      .eq("id", run.id);
    throw e;
  }
}
