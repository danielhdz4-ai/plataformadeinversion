import { dryRun, getSupabase, maxListings } from "./env.mjs";
import { geocodeSpain } from "./geocode-es.mjs";
import {
  HABITACLIA_SALE_ZONES,
  createHabitacliaBrowser,
  fetchHabitacliaWithBrowser,
  zoneFallbackGeo,
} from "./habitaclia-api.mjs";
import { nearAnchor, normalizeCp } from "./cp-utils.mjs";
import { archiveUnseenInZone } from "./stale-zone-archive.mjs";

const PORTAL = "habitaclia";

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function runHabitacliaSale(options = {}) {
  const postalCodeTarget = normalizeCp(options.postalCodeTarget);
  const cpAnchor = options.anchor ?? null;
  const cpRadiusKm = Number(process.env.SCAN_CP_PORTAL_RADIUS_KM ?? "18");
  const supabase = getSupabase();
  const citySlug = options.citySlug ?? "espana";
  const { data: run, error: runErr } = await supabase
    .from("scrape_runs")
    .insert({ source: PORTAL, city_slug: citySlug, status: "running" })
    .select("id")
    .single();
  if (runErr) throw runErr;

  const globalLimit = maxListings();
  const perZoneLimit = Number(process.env.HABITACLIA_PER_ZONE ?? "0");
  const maxPages = Number(process.env.HABITACLIA_MAX_PAGES ?? "3");
  const zoneFilter = process.env.HABITACLIA_ZONES?.split(",").map((s) => s.trim()).filter(Boolean);
  let zones = options.zones ?? HABITACLIA_SALE_ZONES;
  if (zoneFilter?.length) {
    zones = zones.filter((z) => zoneFilter.some((f) => z.path.includes(f)));
  }

  let inserted = 0;
  let cards = 0;
  let archived = 0;
  const archiveStale = process.env.ARCHIVE_STALE !== "0";
  const archiveRadiusKm = Number(process.env.HABITACLIA_ARCHIVE_RADIUS_KM ?? "32");

  const zoneCapReached = (zoneInserted) =>
    perZoneLimit > 0 ? zoneInserted >= perZoneLimit : inserted >= globalLimit;

  const browser = await createHabitacliaBrowser();
  try {
    for (const zone of zones) {
      if (perZoneLimit <= 0 && inserted >= globalLimit) break;
      let zoneInserted = 0;
      let zoneGeo =
        (await geocodeSpain(`${zone.name}, España`)) ??
        (await geocodeSpain(`${zone.name}, ${zone.ccaa}, España`)) ??
        zoneFallbackGeo(zone);
      if (!zoneGeo) continue;

      const seenExternalIds = new Set();

      for (let pageNum = 1; pageNum <= maxPages && !zoneCapReached(zoneInserted); pageNum++) {
        const { listings } = await fetchHabitacliaWithBrowser(browser, zone.path, pageNum);
        if (listings.length === 0) break;
        cards += listings.length;

        for (const mapped of listings) {
          if (mapped.externalId) seenExternalIds.add(String(mapped.externalId));
          if (zoneCapReached(zoneInserted)) break;
          if (!mapped.externalId || mapped.price == null || mapped.price < 5000) continue;
          const anchorPt = cpAnchor
            ? { lat: cpAnchor.lat, lng: cpAnchor.lng ?? cpAnchor.lon }
            : null;
          const listingLat = mapped.lat ?? zoneGeo.lat;
          const listingLon = mapped.lon ?? zoneGeo.lon;
          if (postalCodeTarget && anchorPt && !nearAnchor(listingLat, listingLon, anchorPt, cpRadiusKm)) {
            continue;
          }

          const payload = {
            source_portal: PORTAL,
            source_external_id: mapped.externalId,
            operation: "sale",
            title: mapped.title,
            price: mapped.price,
            sqm: mapped.sqm,
            bedrooms: mapped.bedrooms,
            bathrooms: mapped.bathrooms,
            city: zone.name,
            ccaa: zone.ccaa,
            source_url: mapped.sourceUrl,
            thumbnail_url: mapped.thumbnail,
            status: "active",
            geocode_quality: 4,
            scraped_at: new Date().toISOString(),
            postal_code: postalCodeTarget ?? null,
            last_seen_at: new Date().toISOString(),
          };

          if (dryRun()) {
            inserted++;
            continue;
          }
          const { data: upserted, error } = await supabase
            .from("listings")
            .upsert(payload, { onConflict: "source_portal,source_external_id" })
            .select("id")
            .maybeSingle();
          if (!error && upserted?.id) {
            let lat = zoneGeo.lat;
            let lon = zoneGeo.lon;
            const geo =
              (await geocodeSpain(`${mapped.title}, ${zone.name}, España`)) ??
              (mapped.city ? await geocodeSpain(`${mapped.city}, ${zone.ccaa}, España`) : null);
            if (geo) {
              lat = geo.lat;
              lon = geo.lon;
            }
            await supabase.rpc("patch_listing_geom", {
              listing_id: upserted.id,
              lon,
              lat,
            });
            inserted++;
            zoneInserted++;
          }
        }
        await sleep(Number(process.env.PAUSE_MS ?? "2000"));
      }

      if (archiveStale && !dryRun() && seenExternalIds.size >= 5) {
        const arch = await archiveUnseenInZone(supabase, {
          sourcePortal: PORTAL,
          zoneCenter: { lat: zoneGeo.lat, lng: zoneGeo.lon },
          zoneRadiusKm: archiveRadiusKm,
          seenExternalIds,
          minSeen: 5,
        });
        archived += arch.archived ?? 0;
      }
    }

    await supabase
      .from("scrape_runs")
      .update({
        status: "completed",
        finished_at: new Date().toISOString(),
        listings_inserted: inserted,
        error_message: archived > 0 ? `archived_unseen:${archived}` : null,
      })
      .eq("id", run.id);

    return {
      ok: true,
      portal: PORTAL,
      zones: zones.length,
      cards,
      inserted,
      archived,
      dryRun: dryRun(),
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
  } finally {
    await browser.close();
  }
}
