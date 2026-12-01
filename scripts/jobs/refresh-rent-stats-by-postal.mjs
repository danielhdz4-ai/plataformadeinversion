/**
 * Rellena `rent_stats_by_postal` (migración 20251130140000).
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

for (const [path] of [
  [".env.local"],
  ["apps/web/.env.local"],
]) {
  try {
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      if (!line.includes("=") || line.trim().startsWith("#")) continue;
      const i = line.indexOf("=");
      const k = line.slice(0, i).trim();
      if (!process.env[k]) process.env[k] = line.slice(i + 1).trim();
    }
    break;
  } catch {
    /* try next */
  }
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("missing SUPABASE url/key");
  process.exit(1);
}

const supabase = createClient(url, key);
const { data, error } = await supabase.rpc("refresh_rent_stats_by_postal");
if (error) {
  console.error(error.message);
  process.exit(1);
}
console.log(JSON.stringify({ ok: true, rows: Number(data) }));