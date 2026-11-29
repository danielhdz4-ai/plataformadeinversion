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

const picks = [];
for (const cp of ["41001", "08013", "28004", "08001"]) {
  const { data } = await db
    .from("listings")
    .select("id,price,sqm,city,postal_code")
    .eq("postal_code", cp)
    .eq("status", "active")
    .eq("operation", "sale")
    .not("sqm", "is", null)
    .order("scraped_at", { ascending: false })
    .limit(2);
  for (const r of data ?? []) picks.push(r);
}

for (const it of picks) {
  const r = await fetch("https://radarinversion.com/api/listings/summary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids: [it.id] }),
  });
  const j = await r.json();
  const s = j.summaries?.[it.id];
  const roi = s?.roi;
  const opp = s?.opportunity;
  console.log(
    `${it.postal_code} ${it.city}: ${Math.round(it.price)} € · ${it.sqm} m² | alquiler ${
      roi?.rentEstMonthly ?? "—"
    } € (${roi?.rentPerM2 ?? "—"} €/m²/mes, ${roi?.rentBasis ?? "—"}, ${roi?.rentConfidence ?? "—"}) | ROI ${
      roi?.grossRoiPct?.toFixed?.(2) ?? "—"
    }% | valoración ${opp?.valuationMid ?? "—"} | desc ${opp?.discountPct ?? "—"}%`
  );
}
