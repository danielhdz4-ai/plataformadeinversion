#!/usr/bin/env node
/**
 * Recuentos geocode + cp_centroids en polígono Madrid ~2 km (escáner buy_to_rent).
 *   node --env-file=.env.local scripts/ops/audit-madrid-scan-geocode.mjs
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan credenciales Supabase");
  process.exit(1);
}

const geojson = JSON.stringify({
  type: "Polygon",
  coordinates: [
    [
      [-3.7198, 40.3988],
      [-3.6878, 40.3988],
      [-3.6878, 40.4348],
      [-3.7198, 40.4348],
      [-3.7198, 40.3988],
    ],
  ],
});

const supabase = createClient(url, key);

const { data: ids, error } = await supabase.rpc("listings_in_polygon_page", {
  geojson,
  page_limit: 2000,
  page_offset: 0,
});
if (error) throw error;
const idList = (ids ?? []).map((r) => r.id);
console.log("polygon_page ids:", idList.length);

if (!idList.length) process.exit(0);

const { data: rows } = await supabase
  .from("listings")
  .select("id, postal_code, geocode_quality, city")
  .in("id", idList.slice(0, 2000));

const nullGeo = (rows ?? []).filter((r) => r.geocode_quality == null).length;
const ge5 = (rows ?? []).filter((r) => r.geocode_quality != null && r.geocode_quality >= 5).length;

const cps = [...new Set((rows ?? []).map((r) => r.postal_code?.slice(0, 5)).filter(Boolean))];
const { data: cents } = await supabase.from("cp_centroids").select("postal_code").in("postal_code", cps);
const have = new Set((cents ?? []).map((c) => c.postal_code));
const missingCp = cps.filter((c) => !have.has(c));

console.log(
  JSON.stringify(
    {
      listingsInPolygonSample: rows?.length ?? 0,
      geocode_quality_null: nullGeo,
      geocode_quality_gte_5: ge5,
      distinctPostalCodes: cps.length,
      postalCodesWithoutCentroid: missingCp.length,
      missingCpSample: missingCp.slice(0, 25),
    },
    null,
    2
  )
);