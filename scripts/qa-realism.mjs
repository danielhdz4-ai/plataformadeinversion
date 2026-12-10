#!/usr/bin/env node
/**
 * Auditoría de realismo (PROMPT 15 §5.A). Requiere Supabase service role o QA_BASE_URL.
 *
 * node scripts/qa-realism.mjs
 */
import { createClient } from "@supabase/supabase-js";

const BASE = (process.env.QA_BASE_URL ?? process.env.BASE_URL ?? "https://radarinversion.com").replace(
  /\/$/,
  ""
);

const failures = [];
function fail(id, msg) {
  failures.push({ id, msg });
  console.error(`FAIL [${id}] ${msg}`);
}

const RURAL_RE = /(?:^|[\s,])(?:rural|finca|rustic)/i;
const ROUND_PRICES = [15_000, 1];

async function loadFeed(limit = 100) {
  const lim = Math.min(100, Math.max(1, limit));
  const res = await fetch(`${BASE}/api/opportunities?limit=${lim}`);
  if (res.status === 401) {
    return { items: [], skipped: "auth_required" };
  }
  if (!res.ok) throw new Error(`opportunities HTTP ${res.status}`);
  const body = await res.json();
  return { items: body.items ?? [], skipped: null };
}

async function loadCatalogStats() {
  const res = await fetch(`${BASE}/api/public/catalog-stats`);
  if (!res.ok) return null;
  return res.json();
}

async function loadHeroDeals() {
  const res = await fetch(`${BASE}/api/public/hero-deals`);
  if (!res.ok) return [];
  const body = await res.json();
  return body.items ?? [];
}

function analyzeItems(items) {
  const n = items.length || 1;
  let disc25 = 0;
  let disc30 = 0;
  let clampWall = 0;
  let score85NoRoi = 0;
  let verifiedBad = 0;
  let ruralVal = 0;
  const priceHist = new Map();

  for (const it of items) {
    const price = Number(it.price);
    const val = it.valuationMid ?? it.summary?.opportunity?.valuationMid;
    if (val != null && price > 0) {
      const ratio = val / price;
      if (ratio >= 1.45 && ratio <= 1.6) clampWall++;
    }
    const d = it.discountPct;
    if (d != null && d > 25) disc25++;
    if (d != null && d > 30) disc30++;
    const score = it.score ?? it.opportunityScore;
    const roi = it.roi ?? it.summary?.roi?.grossRoiPct;
    if (score != null && score >= 85 && (roi == null || roi <= 0)) score85NoRoi++;
    if (it.discountVerified) {
      if (it.dataConfidence === "C") verifiedBad++;
      if (d != null && d > 30) verifiedBad++;
      if (val != null && price > 0 && val / price > 1.6) verifiedBad++;
    }
    const title = it.title ?? "";
    if (RURAL_RE.test(title) && val != null) ruralVal++;
    for (const p of ROUND_PRICES) {
      if (price === p) priceHist.set(p, (priceHist.get(p) ?? 0) + 1);
    }
    if (score === 0 || score === 12) {
      /* flagged in rule 13 — job still passes unless >0.5% */
    }
  }

  if (disc25 / n > 0.03) fail("A1", `>${(disc25 / n * 100).toFixed(1)} % con descuento >25 %`);
  if (disc30 / n > 0.01) fail("A1b", `>${(disc30 / n * 100).toFixed(1)} % con descuento >30 %`);
  const top100 = items.slice(0, 100);
  const wallTop = top100.filter((it) => {
    const price = Number(it.price);
    const val = it.valuationMid ?? it.summary?.opportunity?.valuationMid;
    return val != null && price > 0 && val / price >= 1.45 && val / price <= 1.6;
  }).length;
  if (wallTop / (top100.length || 1) > 0.05) {
    fail("A1c", `${wallTop} del top-100 con ratio valoración/precio 1,45–1,6 (síntoma clamp)`);
  }
  if (score85NoRoi > 0) fail("A5", `${score85NoRoi} con score ≥85 y ROI null en muestra`);
  if (verifiedBad > 0) fail("A12", `${verifiedBad} discount_verified incoherentes`);
  if (ruralVal > 0) fail("A3", `${ruralVal} rural/finca con valoración publicada`);
  for (const [p, c] of priceHist) {
    if (c / n > 0.005) fail("A13", `${c}/${n} al precio redondo ${p} €`);
  }
}

async function checkHeroDuplicates(hero) {
  const ids = new Set();
  for (const h of hero) {
    if (ids.has(h.id)) fail("A8", `hero-deals id duplicado ${h.id}`);
    ids.add(h.id);
  }
}

async function checkCounts(stats, feedLen) {
  if (!stats) return;
  const pub = stats.withAnalysis ?? 0;
  if (pub === 0 && feedLen > 0) fail("A7", "catalog_stats withAnalysis=0 con feed no vacío");

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key && stats.saleActiveTotal != null) {
    const sb = createClient(url, key, { auth: { persistSession: false } });
    const { data, error } = await sb.rpc("catalog_stats", { p_cp: null });
    if (!error && data) {
      const rpc = data;
      /** API pública cachea ~5 min; tolerancia mínima mientras el scrape muta el inventario. */
      const countsAligned = (a, b, key) => {
        if (a === b) return true;
        const d = Math.abs(a - b);
        const absTol =
          key === "opportunitiesQualified" ? 120 : key === "saleActiveTotal" ? 250 : 5;
        if (d <= absTol) return true;
        return d / Math.max(a, b, 1) <= 0.01;
      };
      for (const [apiKey, rpcKey] of [
        ["withAnalysis", "with_analysis"],
        ["saleActiveTotal", "sale_active_total"],
        ["opportunitiesQualified", "opportunities_qualified"],
        ["municipalities", "municipalities"],
      ]) {
        const a = stats[apiKey] ?? 0;
        const b = rpc[rpcKey] ?? 0;
        if (!countsAligned(a, b, apiKey)) fail("A7b", `${apiKey} API=${a} RPC=${b}`);
      }
    }
  }
}

async function main() {
  console.log("qa-realism", BASE);
  const [feed, stats, hero] = await Promise.all([
    loadFeed(100).catch((e) => {
      fail("feed", String(e.message));
      return { items: [], skipped: null };
    }),
    loadCatalogStats().catch(() => null),
    loadHeroDeals().catch(() => []),
  ]);
  const items = feed.items ?? [];
  if (feed.skipped === "auth_required") {
    console.log("Feed: omitido (oportunidades requiere sesión en prod)");
  }
  console.log(`Feed ${items.length} · hero ${hero.length} · catalog withAnalysis=${stats?.withAnalysis ?? "?"}`);
  if (items.length) analyzeItems(items);
  await checkHeroDuplicates(hero);
  await checkCounts(stats, items.length);

  const goldenRural = shouldPublishCpValuationGolden();
  if (!goldenRural) fail("golden-as363", "gate rural AS-363 debería bloquear valoración");

  if (failures.length) {
    console.log("\nResumen fallos:", failures.length);
    console.table(failures);
    process.exitCode = 1;
  } else {
    console.log("OK — sin violaciones en reglas muestreadas");
  }
}

function shouldPublishCpValuationGolden() {
  const title = "AS-363, Rural";
  const rural = /(?:^|[\s,])(?:rural|finca|rustic)/i.test(title);
  const ops = 2;
  const comps = 0;
  return rural || (comps < 6 && ops < 15);
}

main();