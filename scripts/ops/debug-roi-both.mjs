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
const id = "9766cdaf-ff26-494d-a2cb-661ac4b9f3ea";
const r = await fetch("https://radarinversion.com/api/listings/summary", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ ids: [id], light: true }),
});
const j = await r.json();
console.log("light", JSON.stringify(j.summaries?.[id]?.roi));
const r2 = await fetch("https://radarinversion.com/api/listings/summary", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ ids: [id] }),
});
const j2 = await r2.json();
console.log("full ", JSON.stringify(j2.summaries?.[id]?.roi));
