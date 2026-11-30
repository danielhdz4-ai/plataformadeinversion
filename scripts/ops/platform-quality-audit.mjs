/**
 * Auditoría premium: datos, scrapers, ROI y oportunidades (una sola salida JSON).
 * Uso: node scripts/ops/platform-quality-audit.mjs [baseUrl]
 */
import { createRequire } from "node:module";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

loadJobEnv();

const require = createRequire(import.meta.url);
const BASE = (process.argv[2] ?? process.env.NEXT_PUBLIC_SITE_URL ?? "https://radarinversion.com").replace(
  /\/$/,
  ""
);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key || key.includes("[SENSITIVE]")) {
  console.error(
    JSON.stringify({
      ok: false,
      error: "missing_supabase_creds",
      hint: "Define SUPABASE_SERVICE_ROLE_KEY en apps/web/.env.local (no uses placeholders de vercel pull).",
    })
  );
  process.exit(1);
}

const { createClient } = require("../../apps/web/node_modules/@supabase/supabase-js");
const db = createClient(url, key);

const PORTALS = [
  "fotocasa",
  "pisos_com",
  "kelify",
  "habitaclia",
  "hipoges",
  "solvia",
  "altamira",
  "servihabitat",
];

async function countActiveSales() {
  const { count, error } = await db
    .from("listings")
    .select("id", { count: "exact", head: true })
    .eq("operation", "sale")
    .eq("status", "active");
  if (error) throw error;
  return count ?? 0;
}

async function portalStats() {
  const out = {};
  for (const p of PORTALS) {
    const { count, error } = await db
      .from("listings")
      .select("id", { count: "exact", head: true })
      .eq("operation", "sale")
      .eq("status", "active")
      .eq("source_portal", p);
    if (error) out[p] = { error: error.message };
    else {
      const since = new Date(Date.now() - 7 * 86400000).toISOString();
      const { count: fresh } = await db
        .from("listings")
        .select("id", { count: "exact", head: true })
        .eq("operation", "sale")
        .eq("status", "active")
        .eq("source_portal", p)
        .gte("scraped_at", since);
      out[p] = { active: count ?? 0, fresh7d: fresh ?? 0 };
    }
  }
  return out;
}

async function scrapeHealth() {
  const since = new Date(Date.now() - 48 * 3600_000).toISOString();
  const { data, error } = await db
    .from("scrape_runs")
    .select("source, status, listings_inserted, started_at, error_message")
    .gte("started_at", since)
    .order("started_at", { ascending: false })
    .limit(400);
  if (error) return { error: error.message };
  const bySource = {};
  for (const row of data ?? []) {
    const k = row.source ?? "unknown";
    if (!bySource[k]) bySource[k] = { runs: 0, failed: 0, zeroInserts: 0, lastAt: row.started_at };
    const b = bySource[k];
    b.runs++;
    if (row.status === "failed") b.failed++;
    if ((row.listings_inserted ?? 0) === 0) b.zeroInserts++;
  }
  return { since, bySource, sampleFailures: (data ?? []).filter((r) => r.status === "failed").slice(0, 8) };
}

async function roiSnapshot() {
  const { count: withInv } = await db
    .from("listing_investment")
    .select("listing_id, listings!inner(id)", { count: "exact", head: true })
    .eq("listings.operation", "sale")
    .eq("listings.status", "active");

  const { count: opportunities } = await db
    .from("listings")
    .select("id", { count: "exact", head: true })
    .eq("operation", "sale")
    .eq("status", "active")
    .eq("is_opportunity", true);

  const { count: oppFresh } = await db
    .from("listings")
    .select("id", { count: "exact", head: true })
    .eq("operation", "sale")
    .eq("status", "active")
    .eq("is_opportunity", true)
    .gte("scraped_at", new Date(Date.now() - 14 * 86400000).toISOString());

  const { count: highConfRoi } = await db
    .from("listing_investment")
    .select("listing_id, listings!inner(id)", { count: "exact", head: true })
    .eq("listings.operation", "sale")
    .eq("listings.status", "active")
    .eq("rent_confidence", "high")
    .gt("roi_gross", 0)
    .lte("roi_gross", 25);

  return { withInv: withInv ?? 0, opportunities: opportunities ?? 0, oppFresh14d: oppFresh ?? 0, highConfRoi: highConfRoi ?? 0 };
}

async function prodSmoke() {
  const paths = ["/api/health", "/api/platform/stats"];
  const out = {};
  for (const p of paths) {
    try {
      const t = Date.now();
      const res = await fetch(BASE + p, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(25_000) });
      const text = await res.text();
      let json = null;
      try {
        json = JSON.parse(text);
      } catch {
        json = { raw: text.slice(0, 200) };
      }
      out[p] = { status: res.status, ms: Date.now() - t, ok: res.ok, body: json };
    } catch (e) {
      out[p] = { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  }
  return out;
}

const salesActive = await countActiveSales();
const portals = await portalStats();
const scrape = await scrapeHealth();
const roi = await roiSnapshot();
const smoke = await prodSmoke();

const gates = {
  listingsMin: salesActive >= 25_000,
  portalsAllLive: PORTALS.every((p) => (portals[p]?.active ?? 0) > 0),
  opportunitiesMin: (roi.opportunities ?? 0) >= 500,
  healthOk: smoke["/api/health"]?.body?.ok === true,
  investmentCoveragePct: salesActive ? Math.round(((roi.withInv ?? 0) / salesActive) * 1000) / 10 : 0,
};

console.log(
  JSON.stringify(
    {
      ok: Object.values(gates).filter((v) => typeof v === "boolean").every(Boolean),
      at: new Date().toISOString(),
      baseUrl: BASE,
      salesActive,
      gates,
      portals,
      roi,
      scrape,
      smoke,
      premiumNotes: [
        "ROI en UI solo con rent_confidence defendible (ver grossRoiForDisplay).",
        "Oportunidades = job sync-listing-opportunities + flags is_opportunity.",
        "Scrapers: workflows tier1/tier2 + bancos + P1; revisar scrape_runs.failed.",
      ],
    },
    null,
    2
  )
);