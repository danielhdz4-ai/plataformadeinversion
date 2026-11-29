import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
for (const line of readFileSync("apps/web/.env.local", "utf8").split(/\r?\n/)) {
  if (!line.includes("=") || line.trim().startsWith("#")) continue;
  const i = line.indexOf("=");
  if (!process.env[line.slice(0, i).trim()]) process.env[line.slice(0, i).trim()] = line.slice(i + 1).trim();
}
const { createClient } = require("../../apps/web/node_modules/@supabase/supabase-js");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const { data } = await db
  .from("listings")
  .select("id")
  .eq("postal_code", "28004")
  .eq("status", "active")
  .eq("operation", "sale")
  .not("sqm", "is", null)
  .order("scraped_at", { ascending: false })
  .limit(1);
const id = data[0].id;
const r = await fetch("https://radarinversion.com/api/listings/summary", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ ids: [id] }),
});
const j = await r.json();
console.log(JSON.stringify(j.summaries?.[id]?.roi, null, 1));
