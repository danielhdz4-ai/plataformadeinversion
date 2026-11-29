/**
 * Verifica la nueva valoración en producción: precio, valoración, descuento y €/m² de referencia.
 */
import { chromium } from "playwright";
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

const ids = [];
for (const cp of ["08001", "28004", "41001", "08013"]) {
  const { data } = await db
    .from("listings")
    .select("id,price,sqm")
    .eq("postal_code", cp)
    .eq("status", "active")
    .eq("operation", "sale")
    .not("sqm", "is", null)
    .order("scraped_at", { ascending: false })
    .limit(2);
  for (const r of data ?? []) ids.push({ ...r, cp });
}

for (const it of ids) {
  const r = await fetch("https://radarinversion.com/api/listings/summary", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: [it.id] }) });
  const j = await r.json();
  const s = j.summaries?.[it.id];
  const opp = s?.opportunity ?? null;
  console.log(
    `${it.cp} ${Math.round(it.price)} € · ${it.sqm} m² (${Math.round(it.price / it.sqm)} €/m²) → valoración ${
      opp?.valuationMid ?? "—"
    } | desc ${opp?.discountPct ?? "—"}% | conf ${opp?.valuationConfidence ?? "—"} | ref €/m² ${
      s?.neighborhood?.cpAvgPriceM2?.toFixed?.(0) ?? "—"
    } | mediana CP ${s?.neighborhood?.listingPriceM2Median?.toFixed?.(0) ?? "—"}`
  );
}

// Comprobación de tema en producción (captura claro/oscuro)
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto("https://radarinversion.com/app/explorar?cp=41001", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(5000);
await page.screenshot({ path: "theme-dark.png" });
await browser.close();
