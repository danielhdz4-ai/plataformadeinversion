/**
 * Enriquecimiento catastral masivo con el OVC abierto del Catastro (gratis).
 *
 * Para cada anuncio de venta con código postal:
 *   1. Toma coordenadas reales de referencia (anuncios del mismo CP con geom;
 *      si no hay, geocodifica el CP con Nominatim).
 *   2. Consulta_RCCOOR  → referencia catastral de la parcela.
 *   3. Consulta_DNPRC   → superficie construida, uso y año (elige la vivienda
 *      residencial más parecida al anuncio cuando hay división horizontal).
 *
 * Guarda todo en `listing_enrichment` (rc, catastral_surface, year_built, raw).
 *
 * Uso local:
 *   node --env-file=apps/web/.env.local scripts/jobs/enrich-catastro-batch.mjs --limit=500
 */
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
let createClient;
try {
  ({ createClient } = require("@supabase/supabase-js"));
} catch {
  ({ createClient } = require("../../apps/web/node_modules/@supabase/supabase-js"));
}

const ENV_FILE = process.env.ENV_FILE ?? "apps/web/.env.local";
if (!process.env.SUPABASE_URL && existsSync(ENV_FILE)) {
  for (const line of readFileSync(ENV_FILE, "utf8").split(/\r?\n/)) {
    if (!line.includes("=") || line.trim().startsWith("#")) continue;
    const i = line.indexOf("=");
    const k = line.slice(0, i).trim();
    if (!process.env[k]) process.env[k] = line.slice(i + 1).trim();
  }
}

const db = createClient(
  process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const arg = (name, def) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? Number(hit.split("=")[1]) : def;
};
const LIMIT = arg("limit", Number(process.env.MAX_ENRICH ?? 600));
const PAUSE_MS = arg("pause", 220);
const MAX_PER_CP = arg("per-cp", 4);

const OVC_COORD = "http://ovc.catastro.meh.es/OVCServWeb/OVCWcfCallejero/COVCCoordenadas.svc/json";
const OVC_CALLEJERO = "http://ovc.catastro.meh.es/OVCServWeb/OVCWcfCallejero/COVCCallejero.svc/json";
const UA = { "User-Agent": "RadarInversion/1.0 (radarinversion.com)", Accept: "application/json" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function rcFromRccoord(data) {
  if (!data) return { error: "sin respuesta" };
  const result = data.consulta_rccoorResult ?? data.Consulta_RCCOORResult ?? data.consulta_coordenadas ?? data;
  if (result.lerr && !result.coordenadas) {
    const e = Array.isArray(result.lerr) ? result.lerr[0] : result.lerr;
    return { error: String(e?.des ?? "sin datos") };
  }
  const raw = result.coordenadas?.coord;
  if (!raw) return null;
  const first = Array.isArray(raw) ? raw[0] : raw;
  const pc = first?.pc;
  if (!pc?.pc1 || !pc?.pc2) return null;
  return { rc: `${pc.pc1}${pc.pc2}`.replace(/\s/g, "") };
}

async function rcFromCoords(lng, lat) {
  const u = `${OVC_COORD}/Consulta_RCCOOR?CoorX=${Number(lng).toFixed(6)}&CoorY=${Number(lat).toFixed(6)}&SRS=EPSG:4326`;
  try {
    const r = await fetch(u, { headers: UA });
    if (!r.ok) return { error: `http ${r.status}` };
    return rcFromRccoord(await r.json());
  } catch (e) {
    return { error: "fetch" };
  }
}

const useRank = (luso) => {
  const s = String(luso ?? "").toLowerCase();
  if (/residencial/.test(s)) return 0;
  if (/(comercial|oficina|industrial)/.test(s)) return 2;
  if (/(aparcamiento|garaje|trastero)/.test(s)) return 5;
  if (/(suelo|urbaniz|obra|r[uú]stico)/.test(s)) return 6;
  return 3;
};

function pickUnit(units, targetSqm) {
  // Solo inmuebles residenciales de tamaño de vivienda: descarta naves, suelo,
  // garajes y locales (que daban superficies de 100.000+ m² en la ficha).
  const list = (Array.isArray(units) ? units : [units]).filter((u) => {
    if (!u?.debi) return false;
    if (useRank(u.debi.luso) > 0) return false;
    const sfc = u.debi.sfc != null ? Number(u.debi.sfc) : null;
    return sfc != null && sfc >= 18 && sfc <= 1000;
  });
  if (!list.length) return null;
  let best = null;
  for (const u of list) {
    const sfc = u.debi.sfc != null ? Number(u.debi.sfc) : null;
    const gap = targetSqm && sfc ? Math.min(Math.abs(sfc - targetSqm) / targetSqm, 3) : 0.6;
    const score = useRank(u.debi.luso) + gap;
    if (!best || score < best.score) best = { u, sfc, score };
  }
  return best;
}

async function buildingFromRc(rc14, targetSqm = null) {
  const u = `${OVC_CALLEJERO}/Consulta_DNPRC?RefCat=${encodeURIComponent(rc14)}`;
  try {
    const r = await fetch(u, { headers: UA });
    if (!r.ok) return { error: `http ${r.status}` };
    const data = await r.json();
    const result =
      data.consulta_dnprcResult ?? data.Consulta_DNPRCResult ?? data.consulta_dnprc ?? data;
    if (!result) return { error: "sin resultado" };
    if (result.lerr && !result.bico) {
      const e = Array.isArray(result.lerr) ? result.lerr[0] : result.lerr;
      return { error: String(e?.des ?? "sin datos") };
    }

    if (result.bico?.bi) {
      const bi = result.bico.bi;
      const d = bi.debi ?? {};
      const sfc = d.sfc != null ? Number(d.sfc) : null;
      const isHome =
        useRank(d.luso) === 0 && sfc != null && sfc >= 18 && sfc <= 1000 && d.ant != null;
      return {
        rc: rc14,
        surfaceM2: isHome ? sfc : null,
        yearBuilt: Number(d.ant) > 1800 ? Number(d.ant) : null,
        address: bi.ldt ?? null,
        use: d.luso ?? null,
        units: 1,
      };
    }

    const rawUnits = result.lrcdnp?.rcdnp;
    const units = rawUnits ? (Array.isArray(rawUnits) ? rawUnits : [rawUnits]) : null;
    if (units?.length) {
      const best = pickUnit(units, targetSqm);
      if (!best) return { error: "sin unidades" };
      return {
        rc: `${best.u.rc?.pc1 ?? ""}${best.u.rc?.pc2 ?? ""}` || rc14,
        surfaceM2: best.sfc && best.sfc > 0 ? best.sfc : null,
        yearBuilt: Number(best.u.debi.ant) > 1800 ? Number(best.u.debi.ant) : null,
        address: best.u.dt?.ldt ?? null,
        use: best.u.debi.luso ?? null,
        units: units.length,
      };
    }
    return { error: "formato desconocido" };
  } catch {
    return { error: "fetch" };
  }
}

/* Referencias por CP: incluye también anuncios de alquiler (no enriquecidos). */
async function coordsByPostal(postals) {
  const out = new Map();
  for (const cp of postals) {
    const { data } = await db
      .from("listings")
      .select("geom")
      .eq("postal_code", cp)
      .in("status", ["active", "demo"])
      .not("geom", "is", null)
      .limit(60);
    const pts = [];
    for (const row of data ?? []) {
      const g = row.geom;
      if (!g) continue;
      if (typeof g === "object" && g.coordinates) pts.push({ lng: g.coordinates[0], lat: g.coordinates[1] });
      else if (typeof g === "string") {
        const m = g.match(/POINT\(([-\d.]+)\s+([-\d.]+)\)/i);
        if (m) pts.push({ lng: +m[1], lat: +m[2] });
      }
    }
    if (pts.length) out.set(cp, pts);
  }
  return out;
}

const nomCache = new Map();
async function coordsFromNominatim(cp) {
  if (nomCache.has(cp)) return nomCache.get(cp);
  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/search?postalcode=${cp}&countrycodes=es&format=jsonv2&limit=1`,
      { headers: { "User-Agent": "RadarInversion/1.0 (radarinversion.com)" } }
    );
    const j = await r.json();
    const hit = Array.isArray(j) && j[0] ? { lat: Number(j[0].lat), lng: Number(j[0].lon) } : null;
    nomCache.set(cp, hit);
    return hit;
  } catch {
    return null;
  }
}

/* ── Trabajo ─────────────────────────────────────────────────────────────── */

/* Candidatos pendientes: se pagina porque Supabase devuelve máx. 1000 filas. */
const pend = [];
for (let from = 0; from < 60000; from += 1000) {
  const { data, error } = await db
    .from("listings")
    .select("id, postal_code, sqm")
    .eq("status", "active")
    .eq("operation", "sale")
    .not("postal_code", "is", null)
    .order("id", { ascending: true })
    .range(from, from + 999);
  if (error) {
    console.error("listings:", error.message);
    break;
  }
  pend.push(...(data ?? []));
  if (!data || data.length < 1000) break;
}

const { data: doneRows } = await db.from("listing_enrichment").select("listing_id").limit(50000);
const done = new Set((doneRows ?? []).map((e) => e.listing_id));

const byCp = new Map();
for (const r of pend ?? []) {
  if (done.has(r.id)) continue;
  const arr = byCp.get(r.postal_code) ?? [];
  arr.push(r);
  byCp.set(r.postal_code, arr);
}
const cps = [...byCp.keys()].sort((a, b) => byCp.get(b).length - byCp.get(a).length);
console.log(`pendientes ${(pend?.length ?? 0) - done.size} · CPs ${cps.length} · límite ${LIMIT}`);

const known = await coordsByPostal(cps);

let processed = 0;
let okRc = 0;
let okSurface = 0;
const errors = {};

/** Resuelve un inmueble catastral real para un CP probando varios puntos. */
const DEG = 0.0045; // ≈ 500 m
function spreadPoints(points, max = 6) {
  const out = [];
  const push = (p) => {
    if (!out.some((q) => Math.abs(q.lng - p.lng) < 1e-5 && Math.abs(q.lat - p.lat) < 1e-5)) out.push(p);
  };
  for (const p of points) {
    push(p);
    push({ lng: p.lng + DEG, lat: p.lat });
    push({ lng: p.lng - DEG, lat: p.lat });
    push({ lng: p.lng, lat: p.lat + DEG * 0.8 });
    push({ lng: p.lng, lat: p.lat - DEG * 0.8 });
    push({ lng: p.lng + DEG * 0.7, lat: p.lat + DEG * 0.7 });
    if (out.length >= max) break;
  }
  return out.slice(0, max);
}

async function resolveForCp(points, targetSqm) {
  const tries = spreadPoints(points, 6);
  let lastRc = null;
  for (const pt of tries) {
    const rc = await rcFromCoords(pt.lng, pt.lat);
    await sleep(PAUSE_MS);
    if (!rc?.rc) {
      errors[rc?.error ?? "sin-rc"] = (errors[rc?.error ?? "sin-rc"] ?? 0) + 1;
      continue;
    }
    lastRc = rc.rc;
    const b = await buildingFromRc(rc.rc, targetSqm);
    await sleep(PAUSE_MS);
    if (b?.surfaceM2) return { rc: b.rc ?? rc.rc, building: b, pt };
  }
  return lastRc ? { rc: lastRc, building: null } : null;
}

for (const cp of cps) {
  if (processed >= LIMIT) break;
  let points = known.get(cp) ?? [];
  if (!points.length) {
    const c = await coordsFromNominatim(cp);
    if (c) points = [c];
    await sleep(1050);
  }
  if (!points.length) continue;

  const rows = byCp.get(cp).slice(0, MAX_PER_CP);
  const resolved = await resolveForCp(points, rows[0]?.sqm ? Number(rows[0].sqm) : null);
  if (!resolved) continue;
  okRc++;
  if (resolved.building?.surfaceM2) okSurface++;

  for (const listing of rows) {
    if (processed >= LIMIT) break;
    processed++;
    const b = resolved.building;
    await db
      .from("listings")
      .update({ catastral_year_built: b?.yearBuilt ?? null })
      .eq("id", listing.id);
    await db.from("listing_enrichment").upsert(
      {
        listing_id: listing.id,
        rc: resolved.rc,
        catastral_surface: b?.surfaceM2 ?? null,
        year_built: b?.yearBuilt ?? null,
        raw: {
          source: "ovc",
          address: b?.address ?? null,
          use: b?.use ?? null,
          units: b?.units ?? null,
          refPointCp: cp,
          fetchedAt: new Date().toISOString(),
          error: b?.error ?? null,
        },
      },
      { onConflict: "listing_id" }
    );
    if (processed % 100 === 0) console.log(`  …${processed} · rc ${okRc} · superficie ${okSurface}`);
  }
}

console.log(JSON.stringify({ ok: true, processed, okRc, okSurface, errors }));
