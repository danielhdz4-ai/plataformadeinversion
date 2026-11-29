// Diagnóstico del feed: cuántas filas caen por cada criterio y cuánto tarda.
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync("apps/web/.env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    })
);
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;
async function get(path) {
  const t = Date.now();
  const r = await fetch(`${url}/rest/v1/${path}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}`, Prefer: "count=exact" },
  });
  const body = await r.json();
  return { ms: Date.now() - t, count: r.headers.get("content-range"), body };
}

const fresh = new Date(Date.now() - 14 * 86400000).toISOString();
const t0 = Date.now();
const rows = await get(
  `listings?select=id,price,city,postal_code,property_kind,source_portal,scraped_at,listing_investment(rent_est,roi_gross,comparables_count,rent_confidence)&status=eq.active&operation=eq.sale&is_opportunity=eq.true&scraped_at=gte.${fresh}&order=scraped_at.desc&limit=1500`
);
console.log("feed query ms", rows.ms, "rows", rows.body.length, "count", rows.count);
const postals = [...new Set(rows.body.map((r) => r.postal_code).filter(Boolean))];
const notary = await get(`notary_stats?select=postal_code,price_m2,avg_price,operations_count&postal_code=in.(${postals.join(",")})`);
const notarySet = new Set(notary.body.map((n) => n.postal_code));
console.log("notary ms", notary.ms, "postals", postals.length, "hits", notarySet.size);
const withYear = rows.body.filter((r) => /año|year|constru/i.test(r.property_kind ?? ""));
const kinds = {};
for (const r of rows.body) kinds[r.property_kind ?? "null"] = (kinds[r.property_kind ?? "null"] ?? 0) + 1;
console.log("kinds", kinds);
const roi = rows.body.map((r) => Number(r.listing_investment?.roi_gross)).filter((n) => Number.isFinite(n));
console.log("with roi_gross", roi.length, "avg", roi.length ? (roi.reduce((a, b) => a + b, 0) / roi.length).toFixed(1) : null);
console.log("total ms", Date.now() - t0);
