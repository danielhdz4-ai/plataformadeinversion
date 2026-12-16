/** Diagnóstico rápido de feed_showcase y RPC espacial. */
import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

loadJobEnv();
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const meta = await sb.from("feed_showcase_meta").select("listable_count, showcase_count, verified_count, listings_count, refreshed_at").eq("id", 1).maybeSingle();
console.log("META", JSON.stringify(meta.data), meta.error?.message ?? "");

const head = await sb
  .from("feed_showcase")
  .select("rank, listing_id, verified, score, engine_score, roi_gross, discount_pct, thumbnail_url, source_portal, city")
  .order("rank", { ascending: true })
  .limit(5);
console.log("HEAD", JSON.stringify(head.data), head.error?.message ?? "");

const v = await sb.from("feed_showcase").select("rank, listing_id, engine_score").eq("verified", true).order("rank", { ascending: true }).limit(5);
console.log("VERIFIED", JSON.stringify(v.data), v.error?.message ?? "");

const rpc = await sb.rpc("rent_comparables_near", {
  p_listing_id: "00000000-0000-4000-8000-000000000001",
  max_m: 1200,
  lim: 1,
  fresh_days: 7,
});
console.log("SPATIAL_RPC", rpc.error ? `ERR ${rpc.error.message}` : "OK");

const map = await sb.rpc("map_listings_in_bbox", {
  min_lng: -3.85,
  min_lat: 40.35,
  max_lng: -3.55,
  max_lat: 40.55,
  max_rows: 50,
});
console.log("MAP_RPC", map.error ? `ERR ${map.error.message}` : `rows=${map.data?.length}`, map.data?.[0] ? Object.keys(map.data[0]).join(",") : "");
