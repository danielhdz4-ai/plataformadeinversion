/**
 * Job catastral en CI (OVC abierto, sin certificado).
 * Lee variables de entorno del runner: SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY.
 */
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let createClient;
try {
  ({ createClient } = require("@supabase/supabase-js"));
} catch {
  ({ createClient } = require("../apps/web/node_modules/@supabase/supabase-js"));
}

const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const arg = (name, def) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? Number(hit.split("=")[1]) : def;
};
const LIMIT = arg("limit", Number(process.env.MAX_ENRICH ?? 400));
const PAUSE_MS = arg("pause", 220);
const MAX_PER_CP = arg("per-cp", 4);

const OVC_COORD = "http://ovc.catastro.meh.es/OVCServWeb/OVCWcfCallejero/COVCCoordenadas.svc/json";
const OVC_CALLEJERO = "http://ovc.catastro.meh.es/OVCServWeb/OVCWcfCallejero/OVCCallejero.svc/json";
const UA = { "User-Agent": "RadarInversion/1.0 (enriquecimiento catastral)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function rcFromRccoord(data) {
  if (!data) return { error: "sin respuesta" };
  const result = data.Consulta_RCCOORResult ?? data.consulta_coordenadas ?? data;
  if (result.lerr && !result.coordenadas) {
    const e = Array.isArray(result.lerr) ? result.lerr[0] : result.lerr;
    return { error: e?.des ?? "sin datos" };
  }
  const coord = result.coordenadas?.coord;
  if (!coord) return null;
  const first = Array.isArray(coord) ? coord[0] : coord;
  const pc = first?.pc;
  if (!pc?.pc1 || !pc?.pc2) return null;
  return { rc: `${pc.pc1}${pc.pc2}`.replace(/\s/g, "") };
}

async function rcFromCoords(lon, lat) {
  const url = `${OVC_COORD}/Consulta_RCCOOR?CoorX=${Number(lon).toFixed(6)}&CoorY=${Number(lat).toFixed(6)}&SRS=EPSG:4326`;
  try {
    const r = await fetch(url, { headers: { ...UA, Accept: "application/json" } });
    if (!r.ok) return null;
    return rcFromRccoord(await r.json());
  } catch {
    return null;
  }
}

const useRank = (luso) => {
  const s = String(luso ?? "").toLowerCase();
  if (/residencial/.test(s)) return 0;
  if (/comercial|oficina/.test(s)) return 1;
  if (/aparcamiento|garaje/.test(s)) return 5;
  return 3;
};

function pickUnit(units, targetSqm) {
  const list = (Array.isArray(units) ? units : [units]).filter((u) => u?.debi);
  if (!list.length) return null;
  const scored = list.map((u) => {
    const sfc = u.debi.sfc != null ? Number(u.debi.sfc) : null;
    const gap = targetSqm && sfc ? Math.min(Math.abs(sfc - targetSqm) / targetSqm, 3) : 0.5;
    return { u, sfc, score: useRank(u.debi.luso) + gap };
  });
  scored.sort((a, b) => a.score - b.score);
  return scored[0];
}

async function buildingFromRc(rc14, targetSqm = null) {
  const url = `${OVC_CALLEJERO}/Consulta_DNPRC?RefCat=${encodeURIComponent(rc14)}`;
  try {
    const r = await fetch(url, { headers: { ...UA, Accept: "application/json" } });
    if (!r.ok) return null;
    const data = await r.json();
    const result = data?.Consulta_DNPRCResult ?? data?.consulta_dnprcResult ?? data;
    if (!result) return null;
    if (result.lerr && !result.bico) {
      const e = Array.isArray(result.lerr) ? result.lerr[0] : result.lerr;
      return { error: String(e?.des ?? "sin datos") };
    }
    if (result.bico?.bi) {
      const bi = result.bico.bi;
      const d = bi.debi ?? {};
      return {
        rc: rc14,
        surfaceM2: d.sfc != null ? Number(d.sfc) : null,
        yearBuilt: Number(d.ant) > 1800 ? Number(d.ant) : null,
        address: bi.ldt ?? null,
        use: d.luso ?? null,
        units: 1,
      };
    }
    const raw = result.lrcdnp?.rcdnp;
    const units = raw ? (Array.isArray(raw) ? raw : [raw]) : null;
    if (units?.length) {
      const best = pickUnit(units, targetSqm);
      if (!best) return { error: "sin unidades" };
      return {
        rc: `${best.u.rc?.pc1 ?? ""}${best.u.rc?.pc2 ?? ""}` || rc14,
        surfaceM2: best.sfc,
        yearBuilt: Number(best.u.debi.ant) > 1800 ? Number(best.u.debi.ant) : null,
        address: best.u.dt?.ldt ?? null,
        use: best.u.debi.luso ?? null,
        units: units.length,
      };
    }
    return { error: "formato no reconocido" };
  } catch {
    return null;
  }
}

async function coordsByPostal(postals) {
  const out = new Map();
  for (const cp of postals) {
    const { data } = await db
      .from("listings")
      .select("geom")
      .eq("postal_code", cp)
      .eq("status", "active")
      .not("geom", "is", null)
      .limit(40);
    const pts = [];
    for (const row of data ?? []) {
      const g = row.geom;
      if (!g) continue;
      if (typeof g === "object" && g.coordinates) pts.push({ lat: g.coordinates[1], lng: g.coordinates[0] });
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
async function coordsFromNom(cp) {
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

const { data: pend } = await db
  .from("listings")
  .select("id, postal_code, sqm")
  .eq("status", "active")
  .eq("operation", "sale")
  .not("postal_code", "is", null)
  .limit(4000);
const { data: doneRows } = await db.from("listing_enrichment").select("listing_id").limit(20000);
const done = new Set((doneRows ?? []).map((e) => e.listing_id));

const byCp = new Map();
for (const r of pend ?? []) {
  if (done.has(r.id)) continue;
  const arr = byCp.get(r.postal_code) ?? [];
  arr.push(r);
  byCp.set(r.postal_code, arr);
}
const cps = [...byCp.keys()].sort((a, b) => byCp.get(b).length - byCp.get(a).length);
console.log(`pendientes ${(pend?.length ?? 0) - done.size} · CPs ${cps.length}`);
const known = await coordsByPostal(cps);

let processed = 0;
let okRc = 0;
let okSurface = 0;
const errors = {};
for (const cp of cps) {
  if (processed >= LIMIT) break;
  let points = known.get(cp) ?? [];
  if (!points.length) {
    const c = await coordsFromNom(cp);
    if (c) points = [c];
    await sleep(1050);
  }
  if (!points.length) continue;
  for (const listing of byCp.get(cp).slice(0, MAX_PER_CP)) {
    if (processed >= LIMIT) break;
    processed++;
    const pt = points[processed % points.length];
    const rc = await rcFromCoords(pt.lng, pt.lat);
    await sleep(PAUSE_MS);
    if (!rc || rc.error) {
      errors[rc?.error ?? "sin-rc"] = (errors[rc?.error ?? "sin-rc"] ?? 0) + 1;
      continue;
    }
    okRc++;
    const b = await buildingFromRc(rc.rc, listing.sqm ? Number(listing.sqm) : null);
    await sleep(PAUSE_MS);
    if (b?.surfaceM2) okSurface++;
    await db.from("listing_enrichment").upsert(
      {
        listing_id: listing.id,
        rc: b?.rc ?? rc.rc,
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
    if (processed % 25 === 0) console.log(`…${processed} · rc ${okRc} · superficie ${okSurface}`);
  }
}
console.log(JSON.stringify({ ok: true, processed, okRc, okSurface, errors }));
