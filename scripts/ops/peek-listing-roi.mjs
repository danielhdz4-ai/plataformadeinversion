import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

loadJobEnv();
const admin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const id = process.argv[2] ?? "20f61eee-3515-4804-b076-562d8a6b319a";
const { data: l } = await admin.from("listings").select("price,bedrooms,title").eq("id", id).single();
const { data: inv } = await admin.from("listing_investment").select("*").eq("listing_id", id).maybeSingle();
const { data: comps } = await admin.rpc("rent_comparables_near", { p_listing_id: id, max_m: 2500, lim: 24 });
console.log(JSON.stringify({ l, inv, compsLen: comps?.length, sample: comps?.[0] }, null, 2));