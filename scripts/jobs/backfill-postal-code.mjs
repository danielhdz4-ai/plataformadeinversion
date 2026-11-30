/**
 * Rellena postal_code: URL → reverse geom → tag por centroides CP.
 *
 * Env:
 *   BACKFILL_POSTAL_PHASE=url|geom|tag|neighbor|all  (default all)
 *   BACKFILL_POSTAL_MAX=500
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { postalCodeFromPisosUrl } from "../scrapers/lib/parse-pisos-ld.mjs";
import { reverseGeocodeSpain } from "../scrapers/lib/geocode-es.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
for (const rel of ["/tmp/vercel-prod.env", "apps/web/.env.local", ".env.local"]) {
  try {
    for (const line of readFileSync(path.join(root, rel), "utf8").split(/\r?\n/)) {
      if (!line.includes("=") || line.trim().startsWith("#")) continue;
      const i = line.indexOf("=");
      const k = line.slice(0, i).trim();
      if (!process.env[k]) process.env[k] = line.slice(i + 1).trim();
    }
  } catch {}
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("missing Supabase env");
  process.exit(1);
}

const supabase = createClient(url, key);
const MAX = Number(process.env.BACKFILL_POSTAL_MAX ?? "800");
const phase = (process.env.BACKFILL_POSTAL_PHASE ?? "all").toLowerCase();
const phases =
  phase === "all" ? ["url", "neighbor", "tag", "geom"] : phase.split(",").map((s) => s.trim()).filter(Boolean);

const CP_RE = /^(0[1-9]\d{3}|[1-4]\d{4}|5[0-2]\d{3})$/;

function postalFromUrl(sourceUrl) {
  return (
    postalCodeFromPisosUrl(sourceUrl) ??
    (() => {
      const m = String(sourceUrl ?? "").match(/(0[1-9]\d{3}|[1-4]\d{4}|5[0-2]\d{3})-\d{9,}/);
      if (m) return m[1];
      const m2 = String(sourceUrl ?? "").match(
        /[\-/_,](0[1-9]\d{3}|[1-4]\d{4}|5[0-2]\d{3})[\-/_,]/
      );
      return m2 ? m2[1] : null;
    })()
  );
}

function coordsFromGeom(geom) {
  if (!geom) return null;
  const c = geom.coordinates;
  if (Array.isArray(c) && c.length >= 2 && Number.isFinite(c[0]) && Number.isFinite(c[1])) {
    return { lng: Number(c[0]), lat: Number(c[1]) };
  }
  return null;
}

async function phaseUrl() {
  const rows = [];
  for (let from = 0; rows.length < MAX * 3; from += 1000) {
    const { data, error } = await supabase
      .from("listings")
      .select("id, source_url, operation")
      .eq("status", "active")
      .or("postal_code.is.null,postal_code.eq.")
      .range(from, from + 999);
    if (error) throw error;
    if (!data?.length) break;
    for (const r of data) {
      const cp = postalFromUrl(r.source_url);
      if (cp && CP_RE.test(cp)) rows.push({ id: r.id, cp });
      if (rows.length >= MAX) break;
    }
    if (data.length < 1000 || rows.length >= MAX) break;
  }

  let updated = 0;
  for (let i = 0; i < rows.length; i += 100) {
    await Promise.all(
      rows.slice(i, i + 100).map(async ({ id, cp }) => {
        const { error } = await supabase.from("listings").update({ postal_code: cp }).eq("id", id);
        if (!error) updated++;
      })
    );
  }
  return { candidates: rows.length, updated };
}

async function phaseGeom() {
  const { data, error } = await supabase
    .from("listings")
    .select("id, geom")
    .eq("status", "active")
    .or("postal_code.is.null,postal_code.eq.")
    .not("geom", "is", null)
    .limit(MAX);
  if (error) throw error;

  let updated = 0;
  let miss = 0;
  for (const row of data ?? []) {
    const pt = coordsFromGeom(row.geom);
    if (!pt) {
      miss++;
      continue;
    }
    const rev = await reverseGeocodeSpain(pt.lat, pt.lng);
    const cp = rev?.postalCode;
    if (!cp || !CP_RE.test(cp)) {
      miss++;
      continue;
    }
    const { error: upErr } = await supabase
      .from("listings")
      .update({ postal_code: cp })
      .eq("id", row.id);
    if (!upErr) updated++;
  }
  return { processed: data?.length ?? 0, updated, miss };
}

async function phaseNeighbor() {
  const limit = Math.min(MAX, 15000);
  const { data, error } = await supabase.rpc("transfer_postal_from_neighbors", {
    p_limit: limit,
    p_max_m: Number(process.env.BACKFILL_POSTAL_NEIGHBOR_M ?? "2200"),
    p_same_portal: process.env.BACKFILL_POSTAL_SAME_PORTAL !== "0",
  });
  if (error) throw error;
  return { updated: Number(data) || 0, limit };
}

async function phaseTag() {
  const { data: centroids, error } = await supabase
    .from("cp_centroids")
    .select("postal_code, lng, lat")
    .limit(800);
  if (error && !/cp_centroids/i.test(error.message)) throw error;
  if (error || !centroids?.length) {
    return { skipped: true, reason: "no_centroids", tagged: 0 };
  }

  let tagged = 0;
  let cps = 0;
  for (const row of centroids ?? []) {
    const cp = String(row.postal_code ?? "");
    if (!CP_RE.test(cp)) continue;
    const lng = Number(row.lng);
    const lat = Number(row.lat);
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;
    const { data: n, error: rpcErr } = await supabase.rpc("tag_listings_postal_code", {
      p_cp: cp,
      p_lng: lng,
      p_lat: lat,
      p_radius_m: Number(process.env.SCRAPE_CP_TAG_RADIUS_M ?? "2800"),
    });
    if (rpcErr) {
      console.warn("tag", cp, rpcErr.message);
      continue;
    }
    if ((n ?? 0) > 0) {
      tagged += Number(n);
      cps++;
    }
  }
  return { centroids: centroids?.length ?? 0, cpsUsed: cps, tagged };
}

const report = { ok: true, phases: {} };
for (const p of phases) {
  if (p === "url") report.phases.url = await phaseUrl();
  else if (p === "neighbor") report.phases.neighbor = await phaseNeighbor();
  else if (p === "geom") report.phases.geom = await phaseGeom();
  else if (p === "tag") report.phases.tag = await phaseTag();
  else console.warn("unknown phase", p);
}
console.log(JSON.stringify(report));