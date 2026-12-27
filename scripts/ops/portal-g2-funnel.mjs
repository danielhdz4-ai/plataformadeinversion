/**
 * Embudo G2 por portal (mismos criterios que refresh_feed_showcase v17).
 *   node --env-file=.env.local scripts/ops/portal-g2-funnel.mjs [--json]
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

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
import { createClient } from "@supabase/supabase-js";

const env = { ...loadEnv(join(root, ".env.local")), ...loadEnv(join(root, "apps/web/.env.local")), ...process.env };
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const svc = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !svc) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  process.exit(2);
}
const sb = createClient(url, svc, { auth: { persistSession: false, autoRefreshToken: false } });

const PORTAL_RAW = {
  idealista: ["idealista", "idealista.es"],
  fotocasa: ["fotocasa"],
  "pisos.com": ["pisos_com", "pisos.com"],
  habitaclia: ["habitaclia"],
  kelify: ["kelify"],
  servihabitat: ["servihabitat"],
};

const ENGINE = "v2-shadow-0.4.2";
/** PostgREST URL overflow con .in() de muchos UUID (≈50 seguro). */
const IN_CHUNK = 50;

async function countListings(inPortals, filterFn) {
  let total = 0;
  for (const [label, vals] of Object.entries(PORTAL_RAW)) {
    let q = sb
      .from("listings")
      .select("id", { count: "exact", head: true })
      .eq("status", "active")
      .eq("operation", "sale")
      .in("source_portal", vals);
    if (filterFn) q = filterFn(q, label);
    const { count, error } = await q;
    if (error) throw error;
    if (inPortals === label || inPortals === null) total += count ?? 0;
  }
  return inPortals === null ? total : null;
}

async function portalCounts() {
  const rows = [];
  for (const [portal, vals] of Object.entries(PORTAL_RAW)) {
    const base = { portal };
    const { count: activos } = await sb
      .from("listings")
      .select("id", { count: "exact", head: true })
      .eq("status", "active")
      .eq("operation", "sale")
      .in("source_portal", vals);
    const { count: listables } = await sb
      .from("listings")
      .select("id", { count: "exact", head: true })
      .eq("status", "active")
      .eq("operation", "sale")
      .eq("is_listable", true)
      .in("source_portal", vals);
    const { data: fsRows } = await sb
      .from("feed_showcase")
      .select("listing_id, verified, source_portal")
      .in("source_portal", vals)
      .eq("verified", true);
    rows.push({
      portal,
      activos: activos ?? 0,
      listables: listables ?? 0,
      feed_showcase_verificado: fsRows?.length ?? 0,
    });
  }
  return rows;
}

/** Muestreo acotado para embudo analítico (máx 4000 listables/portal). */
async function sampleListableIds(portal, limit = 4000) {
  const vals = PORTAL_RAW[portal];
  const { data, error } = await sb
    .from("listings")
    .select("id")
    .eq("status", "active")
    .eq("operation", "sale")
    .eq("is_listable", true)
    .in("source_portal", vals)
    .order("scraped_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map((r) => r.id);
}

function isTraceableRent(price, rentEst, comps) {
  const rent = rentEst != null ? Number(rentEst) : 0;
  const priceN = Number(price);
  if (rent < 150) return false;
  if (
    priceN > 0 &&
    Math.abs(rent - Math.round(priceN * 0.0065)) <= 2 &&
    Number(comps ?? 0) < 3
  ) {
    return false;
  }
  return true;
}

function roiReal(price, rentEst, comps) {
  if (!isTraceableRent(price, rentEst, comps)) return null;
  return Math.round(((rentEst * 12) / price) * 10000) / 100;
}

function g2Verified(row) {
  const a = row.analysis?.[0] ?? row.analysis;
  const discV = a?.discount_verified ?? row.opportunity_discount_verified ?? false;
  const eng = a?.engine_version ?? row.opportunity_engine_version ?? "";
  const conf = String(a?.data_confidence ?? row.opportunity_data_confidence ?? "").toUpperCase();
  const nr = a?.needs_review ?? row.opportunity_needs_review ?? false;
  return discV === true && eng === ENGINE && (conf === "A" || conf === "B") && !nr;
}

function passesValidV17(row, a, li) {
  const score = Number(
    a?.score_for_ranking ?? a?.score_adjusted ?? a?.score ?? row.opportunity_score ?? 0
  );
  const disc = Number(
    a?.discount_conservative_pct ?? a?.discount_mid_pct ?? row.opportunity_discount_pct ?? 0
  );
  const comps = Number(li?.comparables_count ?? 0);
  const roi = roiReal(row.price, li?.rent_est, comps);
  if (roi == null || roi <= 0) return { ok: false, why: "roi_real nulo o renta no trazable" };
  if (Math.abs(roi - 7.8) < 0.05) return { ok: false, why: "ROI artefacto ≈7,8 %" };
  if (roi > 7.8 && comps < 3) return { ok: false, why: "ROI >7,8 % con <3 comparables" };
  if (roi > 8.2 && roi < 8.9 && comps < 3)
    return { ok: false, why: "ROI 8,2–8,9 % con <3 comparables" };
  if (!g2Verified({ ...row, analysis: a })) return { ok: false, why: "no G2 verificado" };
  if (score < 60) return { ok: false, why: "engine_score < 60" };
  if (disc < 5) return { ok: false, why: "discount_pct < 5 %" };
  if (!(disc >= 8 || (roi >= 6 && comps >= 3)))
    return { ok: false, why: "descuento <8 % y no cumple (ROI≥6 con ≥3 comps)" };
  if (disc < 5 && score >= 65) return { ok: false, why: "descuento <5 % con score≥65" };
  return { ok: true, why: null };
}

async function enrichFunnelForPortal(portal) {
  const ids = await sampleListableIds(portal);
  if (!ids.length) return { portal, sample: 0 };

  const analysedSet = new Set();
  for (let i = 0; i < ids.length; i += IN_CHUNK) {
    const chunk = ids.slice(i, i + IN_CHUNK);
    const { data, error } = await sb
      .from("listing_analysis")
      .select("listing_id")
      .eq("engine_version", ENGINE)
      .in("listing_id", chunk)
      .limit(chunk.length);
    if (error) throw error;
    for (const r of data ?? []) analysedSet.add(r.listing_id);
  }

  const inShowcase = new Set();
  for (let i = 0; i < ids.length; i += IN_CHUNK) {
    const chunk = ids.slice(i, i + IN_CHUNK);
    const { data } = await sb
      .from("feed_showcase")
      .select("listing_id")
      .eq("verified", true)
      .in("listing_id", chunk);
    for (const r of data ?? []) inShowcase.add(r.listing_id);
  }

  let con_v2 = 0;
  let conf_ab = 0;
  let renta_traz = 0;
  let g2 = 0;
  let vitrina = 0;
  const dropMotivos = new Map();

  const analysisById = new Map();
  for (let i = 0; i < ids.length; i += IN_CHUNK) {
    const chunk = ids.slice(i, i + IN_CHUNK);
    const { data: aRows, error: aErr } = await sb
      .from("listing_analysis")
      .select(
        "listing_id, engine_version, data_confidence, discount_verified, needs_review, score_for_ranking, score_adjusted, score, discount_conservative_pct, discount_mid_pct"
      )
      .eq("engine_version", ENGINE)
      .in("listing_id", chunk)
      .limit(chunk.length);
    if (aErr) throw aErr;
    for (const a of aRows ?? []) analysisById.set(a.listing_id, a);
  }

  for (let i = 0; i < ids.length; i += 80) {
    const chunk = ids.slice(i, i + 80);
    const { data: rows } = await sb
      .from("listings")
      .select(
        `id, price, opportunity_score, opportunity_discount_verified, opportunity_engine_version,
         opportunity_data_confidence, opportunity_needs_review, opportunity_discount_pct,
         listing_investment(rent_est, comparables_count)`
      )
      .in("id", chunk);
    for (const row of rows ?? []) {
      const a = analysisById.get(row.id);
      const li = Array.isArray(row.listing_investment)
        ? row.listing_investment[0]
        : row.listing_investment;
      if (a) {
        con_v2++;
        const conf = String(a.data_confidence ?? "").toUpperCase();
        if (conf === "A" || conf === "B") conf_ab++;
      } else {
        bump(dropMotivos, "sin listing_analysis engine v2-shadow-0.4.2");
        continue;
      }
      if (!isTraceableRent(row.price, li?.rent_est, li?.comparables_count)) {
        bump(dropMotivos, "rent_est <150 o techo sintético 0,65 % con <3 comparables");
        continue;
      }
      renta_traz++;
      if (!g2Verified({ ...row, analysis: a })) {
        if (!a.discount_verified) bump(dropMotivos, "discount_verified=false");
        else if (a.engine_version !== ENGINE) bump(dropMotivos, "engine_version ≠ v2-shadow-0.4.2");
        else if (!["A", "B"].includes(String(a.data_confidence ?? "").toUpperCase()))
          bump(dropMotivos, "data_confidence ∉ {A,B}");
        else if (a.needs_review) bump(dropMotivos, "needs_review=true");
        continue;
      }
      g2++;
      const v = passesValidV17(row, a, li);
      if (!v.ok) {
        bump(dropMotivos, `valid v17: ${v.why}`);
        continue;
      }
      if (inShowcase.has(row.id)) vitrina++;
      else bump(dropMotivos, "pasa valid v17 pero fuera vitrina (dedupe firma / cupo portal / frescura cleaned)");
    }
  }

  return {
    portal,
    sample: ids.length,
    con_analisis_v2: con_v2,
    confianza_ab: conf_ab,
    renta_trazable: renta_traz,
    descuento_verificado_g2: g2,
    feed_showcase_verificado: vitrina,
    dropMotivos: [...dropMotivos.entries()].sort((a, b) => b[1] - a[1]),
  };
}

function bump(map, k) {
  map.set(k, (map.get(k) ?? 0) + 1);
}

async function listablesSinV2() {
  const out = [];
  for (const [portal, vals] of Object.entries(PORTAL_RAW)) {
    const { data: list } = await sb
      .from("listings")
      .select("id")
      .eq("status", "active")
      .eq("operation", "sale")
      .eq("is_listable", true)
      .in("source_portal", vals)
      .limit(5000);
    const ids = (list ?? []).map((r) => r.id);
    let sin = 0;
    for (let i = 0; i < ids.length; i += IN_CHUNK) {
      const chunk = ids.slice(i, i + IN_CHUNK);
      const { data: have, error } = await sb
        .from("listing_analysis")
        .select("listing_id")
        .eq("engine_version", ENGINE)
        .in("listing_id", chunk)
        .limit(chunk.length);
      if (error) throw error;
      sin += chunk.length - (have?.length ?? 0);
    }
    out.push({ portal, listables_sin_v2: sin, listables_sampled: ids.length });
  }
  return out;
}

async function whyNotListable(portal) {
  const vals = PORTAL_RAW[portal];
  const { data } = await sb
    .from("listings")
    .select("id, listable_reason")
    .eq("status", "active")
    .eq("operation", "sale")
    .eq("is_listable", false)
    .in("source_portal", vals)
    .limit(2000);
  const m = new Map();
  for (const r of data ?? []) {
    const key = r.listable_reason || "sin_reason";
    for (const part of String(key).split(",")) bump(m, part);
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
}

const PORTALS = ["idealista", "fotocasa", "pisos.com", "habitaclia", "kelify", "servihabitat"];

const baseCounts = await portalCounts();
const enriched = [];
for (const p of PORTALS) {
  if ((baseCounts.find((r) => r.portal === p)?.listables ?? 0) > 0) {
    enriched.push(await enrichFunnelForPortal(p));
  } else {
    enriched.push({
      portal: p,
      sample: 0,
      activos_drop: "activos=0 en BD → sin scraper activo o stock archivado",
    });
  }
}

const { data: metaRow } = await sb.from("feed_showcase_meta").select("*").eq("id", 1).maybeSingle();
const pendingByPortal = await listablesSinV2();
const pisosReject = await whyNotListable("pisos.com");

const out = {
  at: new Date().toISOString(),
  meta: metaRow,
  baseCounts,
  enriched,
  pendingByPortal,
  pisosActivosNoListableReasons: pisosReject,
};

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(out, null, 2));
} else {
  console.log("=== EMBUDO POR PORTAL (v17, muestra listables recientes) ===\n");
  for (const b of baseCounts) {
    const e = enriched.find((x) => x.portal === b.portal) ?? {};
    console.log(`## ${b.portal}`);
    console.log(
      `activos ${b.activos} → listables ${b.listables} → v2 ${e.con_analisis_v2 ?? "—"}/${e.sample ?? 0} → A/B ${e.confianza_ab ?? "—"} → renta trazable ${e.renta_trazable ?? "—"} → G2 verif ${e.descuento_verificado_g2 ?? "—"} → vitrina ${b.feed_showcase_verificado}`
    );
    if (b.activos > 0 && b.listables === 0) {
      if (b.portal === "pisos.com") {
        console.log("  Caída activos→listables: top listable_reason en activos no listables:");
        for (const [k, n] of pisosReject) console.log(`    ${n}\t${k}`);
      } else console.log("  Caída activos→listables: revisar computeListable (ROI, score, valoración, foto, m²).");
    }
    if (e.dropMotivos?.length) {
      console.log("  Caídas listables→vitrina (muestra):");
      for (const [motivo, n] of e.dropMotivos.slice(0, 6)) console.log(`    ${n}\t${motivo}`);
    }
    if (e.activos_drop) console.log(`  ${e.activos_drop}`);
    console.log("");
  }
  console.log("Meta vitrina:", metaRow);
  console.log("\nListables sin análisis v2 (muestra hasta 5000/portal):");
  console.table(pendingByPortal);
}