/** Perfila map_listings_in_bbox (Madrid) y comprueba si el bucle de 200 filas lo ralentiza. */
import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

loadJobEnv();
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const bbox = { min_lng: -3.85, min_lat: 40.35, max_lng: -3.55, max_lat: 40.55 };
for (const maxRows of [50, 200, 400]) {
  const t0 = Date.now();
  const { data, error } = await sb.rpc("map_listings_in_bbox", { ...bbox, max_rows: maxRows });
  console.log(`map_listings_in_bbox max_rows=${maxRows}: ${Date.now() - t0} ms rows=${error ? "ERR " + error.message : data?.length}`);
}
const t1 = Date.now();
const { count, error: cErr } = await sb
  .from("listings")
  .select("id", { count: "exact", head: true })
  .eq("status", "active")
  .eq("operation", "sale")
  .not("geom", "is", null);
console.log(`count geom: ${Date.now() - t1} ms`, cErr ? cErr.message : count);
