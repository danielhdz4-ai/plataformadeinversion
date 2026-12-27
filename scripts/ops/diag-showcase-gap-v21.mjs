/**
 * Desglose valid v17 fuera de vitrina (pipeline v21 en memoria, solo service role).
 * node --env-file=.env.local scripts/ops/diag-showcase-gap-v21.mjs [--sweep]
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
function loadEnv(path) {
  const out = {};
  try {
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m) out[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  } catch {
    /* */
  }
  return out;
}
const env = {
  ...loadEnv(join(root, ".env.local")),
  ...loadEnv(join(root, "apps/web/.env.local")),
  ...process.env,
};
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan credenciales Supabase");
  process.exit(2);
}
const sb = createClient(url, key, { auth: { persistSession: false } });

const FRESH_DAYS = 21;
const PORTAL_CAP = 220;
const ENGINE = "v2-shadow-0.4.2";

function freshCutoff() {
  return Date.now() - FRESH_DAYS * 864e5;
}

function cleanedOk(row, li, a) {
  if (!row.thumbnail_url || String(row.thumbnail_url).trim().length < 8) return false;
  if (row.price < 25000 || row.price > 600000) return false;
  if ((row.sqm ?? 0) < 30) return false;
  const pk = row.property_kind ?? "";
  if (["garaje", "trastero", "local", "parking", "oficina", "nave", "terreno"].includes(pk)) return false;
  if ((li?.rent_est ?? 0) < 150) return false;
  return true;
}

function g2Verified(row, a) {
  const discV = a?.discount_verified ?? row.opportunity_discount_verified ?? false;
  const eng = a?.engine_version ?? row.opportunity_engine_version ?? "";
  const conf = String(a?.data_confidence ?? row.opportunity_data_confidence ?? "").toUpperCase();
  const nr = a?.needs_review ?? row.opportunity_needs_review ?? false;
  return discV === true && eng === ENGINE && (conf === "A" || conf === "B") && !nr;
}

function roiReal(price, rentEst, comps) {
  const rent = Number(rentEst ?? 0);
  const priceN = Number(price);
  if (rent < 150 || priceN <= 0) return null;
  if (Math.abs(rent - Math.round(priceN * 0.0065)) <= 2 && Number(comps ?? 0) < 3) return null;
  return Math.round(((rent * 12) / priceN) * 10000) / 100;
}

function passesValidV17(row, a, li) {
  const score = Number(a?.score_for_ranking ?? a?.score_adjusted ?? a?.score ?? row.opportunity_score ?? 0);
  const disc = Number(a?.discount_conservative_pct ?? a?.discount_mid_pct ?? row.opportunity_discount_pct ?? 0);
  const comps = Number(li?.comparables_count ?? 0);
  const roi = roiReal(row.price, li?.rent_est, comps);
  if (roi == null || roi <= 0) return false;
  if (Math.abs(roi - 7.8) < 0.05) return false;
  if (roi > 7.8 && comps < 3) return false;
  if (roi > 8.2 && roi < 8.9 && comps < 3) return false;
  if (!g2Verified(row, a)) return false;
  if (score < 60) return false;
  if (disc < 5) return false;
  if (!(disc >= 8 || (roi >= 6 && comps >= 3))) return false;
  if (disc < 5 && score >= 65) return false;
  return true;
}

function rankScore(engineScore, disc) {
  const s = Number(engineScore);
  return disc < 5 ? Math.min(s, 64) : s;
}

function firmKeys(row) {
  const city = String(row.city ?? "").trim().toLowerCase();
  const price = Math.round(Number(row.price));
  const sqm = Math.round(Number(row.sqm ?? 0));
  const beds = row.bedrooms != null ? Number(row.bedrooms) : -1;
  return {
    strict: `${city}|${price}|${sqm}|${beds}`,
    broad: `${city}|${price}|${sqm}`,
  };
}

async function loadPipelineRows() {
  const rows = [];
  const PAGE = 800;
  for (let off = 0; ; off += PAGE) {
    const { data, error } = await sb
      .from("listings")
      .select(
        `id, title, price, sqm, city, bedrooms, source_portal, thumbnail_url, property_kind,
         last_seen_at, scraped_at, opportunity_score, opportunity_discount_verified,
         opportunity_engine_version, opportunity_data_confidence, opportunity_needs_review, opportunity_discount_pct,
         listing_investment(rent_est, comparables_count),
         listing_analysis!left(engine_version, data_confidence, discount_verified, needs_review,
           score_for_ranking, score_adjusted, score, discount_conservative_pct, discount_mid_pct)`
      )
      .eq("status", "active")
      .eq("operation", "sale")
      .eq("is_listable", true)
      .neq("source_portal", "demo")
      .range(off, off + PAGE - 1);
    if (error) throw error;
    if (!data?.length) break;
    for (const row of data) {
      const portal = String(row.source_portal ?? "").trim().toLowerCase();
      if (!portal) continue;
      const li = Array.isArray(row.listing_investment) ? row.listing_investment[0] : row.listing_investment;
      const analyses = Array.isArray(row.listing_analysis) ? row.listing_analysis : row.listing_analysis ? [row.listing_analysis] : [];
      const a = analyses.find((x) => x.engine_version === ENGINE) ?? analyses[0];
      if (!cleanedOk(row, li, a)) continue;
      const seen = new Date(row.last_seen_at ?? row.scraped_at ?? 0).getTime();
      const stale = seen < freshCutoff();
      const validRules = a && passesValidV17(row, a, li);
      const score = Number(a?.score_for_ranking ?? a?.score_adjusted ?? a?.score ?? row.opportunity_score ?? 0);
      const disc = Number(a?.discount_conservative_pct ?? a?.discount_mid_pct ?? row.opportunity_discount_pct ?? 0);
      const roi = roiReal(row.price, li?.rent_est, li?.comparables_count);
      rows.push({
        id: row.id,
        city: row.city ?? "(sin ciudad)",
        portal,
        seen,
        stale,
        validRules,
        verified: validRules && !stale,
        score,
        disc,
        roi,
        rank_score: rankScore(score, disc),
        ...firmKeys(row),
      });
    }
    if (data.length < PAGE) break;
  }
  return rows;
}

function runPipeline(validFresh, portalCap = PORTAL_CAP) {
  const sorted = [...validFresh].sort((a, b) => {
    if (b.disc !== a.disc) return b.disc - a.disc;
    if (b.rank_score !== a.rank_score) return b.rank_score - a.rank_score;
    if (b.roi !== a.roi) return (b.roi ?? 0) - (a.roi ?? 0);
    return String(b.id).localeCompare(String(a.id));
  });
  sorted.forEach((r, i) => {
    r.rn = i + 1;
  });
  const strictWinner = new Map();
  const broadWinner = new Map();
  for (const r of sorted) {
    if (!strictWinner.has(r.strict) || strictWinner.get(r.strict).rn > r.rn) strictWinner.set(r.strict, r);
    if (!broadWinner.has(r.broad) || broadWinner.get(r.broad).rn > r.rn) broadWinner.set(r.broad, r);
  }
  const ranked = sorted.filter((r) => strictWinner.get(r.strict) === r && broadWinner.get(r.broad) === r);
  const portalN = new Map();
  const portal_capped = [];
  for (const r of ranked) {
    const n = (portalN.get(r.portal) ?? 0) + 1;
    portalN.set(r.portal, n);
    if (n <= portalCap) portal_capped.push(r);
  }
  return { sorted, ranked, portal_capped };
}

const showcaseIds = new Set();
for (let off = 0; ; off += 1000) {
  const { data } = await sb.from("feed_showcase").select("listing_id").eq("verified", true).range(off, off + 999);
  if (!data?.length) break;
  for (const r of data) showcaseIds.add(r.listing_id);
}

const all = await loadPipelineRows();
const staleValid = all.filter((r) => r.validRules && r.stale);
const validFresh = all.filter((r) => r.validRules && !r.stale);
const { sorted, ranked, portal_capped } = runPipeline(validFresh);
const cappedIds = new Set(portal_capped.map((r) => r.id));

const rankedIds = new Set(ranked.map((r) => r.id));
const motives = {};
const byPortal = {};
const byCity = {};

for (const r of sorted) {
  let motivo;
  if (!rankedIds.has(r.id)) motivo = "dedupe_firma";
  else if (!cappedIds.has(r.id)) motivo = "portal_cap_220";
  else if (showcaseIds.has(r.id)) motivo = "en_vitrina";
  else motivo = "portal_capped_sin_fila_showcase";
  if (motivo !== "en_vitrina") {
    motives[motivo] = (motives[motivo] ?? 0) + 1;
    byPortal[r.portal] = byPortal[r.portal] ?? {};
    byPortal[r.portal][motivo] = (byPortal[r.portal][motivo] ?? 0) + 1;
    byCity[r.city] = byCity[r.city] ?? {};
    byCity[r.city][motivo] = (byCity[r.city][motivo] ?? 0) + 1;
  }
}

const exclDedupe = validFresh.length - ranked.length;
const exclPortal = ranked.length - portal_capped.length;

console.log(
  JSON.stringify(
    {
      valid_fresh: validFresh.length,
      valid_stale_fuera_frescura_21d: staleValid.length,
      after_dedupe_firma: ranked.length,
      excluded_dedupe_firma: exclDedupe,
      after_portal_cap_220: portal_capped.length,
      excluded_portal_cap: exclPortal,
      verified_in_showcase_db: showcaseIds.size,
      gap_valid_fresh_minus_showcase: validFresh.length - [...showcaseIds].filter((id) => validFresh.some((r) => r.id === id)).length,
      motivos_fuera_vitrina: motives,
      fuera_por_portal: byPortal,
      fuera_por_ciudad_top: Object.fromEntries(
        Object.entries(byCity)
          .map(([c, v]) => [c, Object.values(v).reduce((a, b) => a + b, 0)])
          .sort((a, b) => b[1] - a[1])
          .slice(0, 15)
          .map(([c]) => [c, byCity[c]])
      ),
      nota_cap_ciudad_60: "No excluye filas del escaparate v21; solo orden del top-100 hero.",
    },
    null,
    2
  )
);

if (process.argv.includes("--sweep")) {
  console.log("\n--- sweep portal_row_cap (tras dedupe) ---");
  for (const cap of [220, 240, 260, 280, 300, 320, 350, 400]) {
    const { portal_capped: pc } = runPipeline(validFresh, cap);
    console.log({ portal_cap: cap, n: pc.length, delta_vs_220: pc.length - portal_capped.length });
  }
  console.log("\n--- sweep fresh_cutoff días (conteo valid v17 si ampliáramos ventana) ---");
  for (const days of [21, 28, 35, 45, 60]) {
    const cut = Date.now() - days * 864e5;
    const vf = all.filter((r) => r.validRules && r.seen >= cut);
    const { portal_capped: pc } = runPipeline(vf, PORTAL_CAP);
    const extraStale = vf.length - validFresh.length;
    console.log({ days, valid_fresh: vf.length, extra_vs_21d: extraStale, tras_dedupe_y_cap220: pc.length });
  }
}