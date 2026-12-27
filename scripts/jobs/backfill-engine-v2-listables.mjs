#!/usr/bin/env node
/**
 * Backfill motor v2 sobre listables activos SIN fila `listing_analysis` de la versión activa.
 *
 * El job diario (`analyze-listings-shadow-pages.mjs`) recorre las ventas por `scraped_at desc`
 * (15 páginas × 500), por lo que los listables más antiguos del escaparate nunca se analizan.
 * Este script prioriza exactamente ese hueco.
 *
 * Uso:
 *   ENGINE_V2=1 node --env-file=.env.local scripts/jobs/backfill-engine-v2-listables.mjs --limit=500
 *   (desde CI: node scripts/ops/run-with-supabase-service-role.mjs node scripts/jobs/backfill-engine-v2-listables.mjs)
 *
 * Env:
 *   ENGINE_VERSION   versión activa (default v2-shadow-0.4.2)
 *   ENGINE_BACKFILL_LIMIT  máx. IDs a analizar en esta pasada (default 500)
 *   ENGINE_BACKFILL_MIN_PRICE ... (filtros de calidad del catálogo listable)
 */
import { createClient } from "@supabase/supabase-js";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { attachSaleCompPools } from "./lib/load-sale-comps-context.mjs";
import { attachRentContext } from "./lib/load-rent-context.mjs";
import { attachCpSaleM2 } from "./lib/load-cp-sale-m2.mjs";
import { attachNotaryContext } from "./lib/load-notary-context.mjs";
import { persistListingValuations } from "./lib/persist-listing-valuation.mjs";
import { publishAnalysisRowsToListings } from "./lib/publish-analysis-to-listing.mjs";
import { existsSync } from "node:fs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const version = process.env.ENGINE_VERSION ?? "v2-shadow-0.4.2";
const limit = Math.max(1, Number(process.env.ENGINE_BACKFILL_LIMIT ?? "500"));
const batchSize = Math.max(1, Math.min(200, Number(process.env.ENGINE_BACKFILL_BATCH ?? "100")));

const argLimit = process.argv.find((a) => a.startsWith("--limit="));
const maxIds = argLimit ? Math.max(1, Number(argLimit.split("=")[1])) : limit;

if (process.env.ENGINE_V2 !== "1" && process.env.ENGINE_V2 !== "true") {
  console.error("ENGINE_V2=1 requerido");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan credenciales Supabase");
  process.exit(1);
}
const supabase = createClient(url, key);

const PAGE = 1000;

const PORTAL_RAW = {
  kelify: ["kelify"],
  servihabitat: ["servihabitat"],
  hipoges: ["hipoges"],
  solvia: ["solvia"],
  altamira: ["altamira"],
  fotocasa: ["fotocasa"],
  "pisos.com": ["pisos_com", "pisos.com"],
  idealista: ["idealista", "idealista.es"],
  habitaclia: ["habitaclia"],
};

async function fetchListableIdsForPortals(portals) {
  const ids = [];
  for (const p of portals) {
    const raw = PORTAL_RAW[p];
    if (!raw?.length) continue;
    for (let off = 0; ; off += PAGE) {
      const { data, error } = await supabase
        .from("listings")
        .select("id")
        .eq("status", "active")
        .eq("operation", "sale")
        .eq("is_listable", true)
        .in("source_portal", raw)
        .order("scraped_at", { ascending: false })
        .range(off, off + PAGE - 1);
      if (error) throw error;
      if (!data?.length) break;
      ids.push(...data.map((r) => r.id));
      if (data.length < PAGE) break;
    }
  }
  return ids;
}

async function fetchAllListableIds() {
  const order = (process.env.ENGINE_BACKFILL_PORTALS ?? "fotocasa,kelify,servihabitat,pisos.com")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const ids = await fetchListableIdsForPortals(order);
  if (ids.length >= maxIds) return ids;
  const { data, error } = await supabase
    .from("listings")
    .select("id")
    .eq("status", "active")
    .eq("operation", "sale")
    .eq("is_listable", true)
    .order("scraped_at", { ascending: false })
    .limit(PAGE * 4);
  if (error) throw error;
  const seen = new Set(ids);
  for (const r of data ?? []) {
    if (!seen.has(r.id)) ids.push(r.id);
  }
  return ids;
}

async function fetchAnalysedIds() {
  const set = new Set();
  for (let off = 0; ; off += PAGE) {
    const { data, error } = await supabase
      .from("listing_analysis")
      .select("listing_id")
      .eq("engine_version", version)
      .range(off, off + PAGE - 1);
    if (error) throw error;
    if (!data?.length) break;
    for (const r of data) set.add(r.listing_id);
    if (data.length < PAGE) break;
  }
  return set;
}

const t0 = Date.now();
const listable = await fetchAllListableIds();
const analysed = await fetchAnalysedIds();
const pending = listable.filter((id) => !analysed.has(id));
console.log(
  JSON.stringify({
    backfill: "engine-v2",
    version,
    listables: listable.length,
    analysed: analysed.size,
    pending: pending.length,
    willProcess: Math.min(maxIds, pending.length),
    ms: Date.now() - t0,
  })
);

const todo = pending.slice(0, maxIds);
if (!todo.length) {
  console.log("Nada pendiente. Fin.");
  process.exit(0);
}

const runner = join(root, "scripts/jobs/lib/run-engine-shadow.mjs");
let totalUpserted = 0;
let totalValuations = 0;
let totalPublished = 0;
let failedBatches = 0;
const batchStart = new Date().toISOString();

if (!existsSync(join(root, "packages/engine/dist/index.js"))) {
  console.error("Falta build: pnpm --filter @pi/roi-engine build && pnpm --filter @pi/engine build");
  process.exit(1);
}

for (let i = 0; i < todo.length; i += batchSize) {
  const chunk = todo.slice(i, i + batchSize);
  const { data: rows, error } = await supabase
    .from("listings")
    .select(
      `
      id, price, sqm, postal_code, ccaa, city, property_kind, title, scraped_at,
      listing_enrichment ( year_built, catastral_surface )
    `
    )
    .in("id", chunk);
  if (error) {
    failedBatches++;
    console.warn(`batch ${i}: select error`, error.message);
    continue;
  }
  if (!rows?.length) continue;

  let payload = rows.map((r) => {
    const enr = Array.isArray(r.listing_enrichment) ? r.listing_enrichment[0] : r.listing_enrichment;
    return {
      id: r.id,
      price: Number(r.price),
      sqmListing: r.sqm != null ? Number(r.sqm) : null,
      sqmCatastro: enr?.catastral_surface != null ? Number(enr.catastral_surface) : null,
      postalCode: r.postal_code,
      ccaa: r.ccaa,
      city: r.city,
      propertyKind: r.property_kind,
      title: r.title,
      yearBuilt: enr?.year_built != null ? Number(enr.year_built) : null,
      scrapedAt: r.scraped_at,
      itpPct: 10,
    };
  });

  try {
    payload = await attachSaleCompPools(supabase, payload);
    payload = await attachCpSaleM2(supabase, payload);
    payload = await attachNotaryContext(supabase, payload);
    payload = await attachRentContext(supabase, payload);
  } catch (e) {
    failedBatches++;
    console.warn(`batch ${i}: context error`, e instanceof Error ? e.message : String(e));
    continue;
  }

  const child = spawnSync(process.execPath, [runner], {
    input: JSON.stringify(payload),
    encoding: "utf8",
    cwd: root,
    env: process.env,
    maxBuffer: 64 * 1024 * 1024,
  });
  if (child.status !== 0) {
    failedBatches++;
    console.warn(`batch ${i}: engine error`, (child.stderr || child.stdout || "").slice(0, 300));
    continue;
  }

  let analyses;
  try {
    analyses = JSON.parse(child.stdout);
  } catch {
    failedBatches++;
    continue;
  }

  let upserted = 0;
  for (const row of analyses) {
    const { error: upErr } = await supabase.from("listing_analysis").upsert(row, {
      onConflict: "listing_id,engine_version",
    });
    if (upErr) {
      console.warn("upsert", row.listing_id, upErr.message);
      continue;
    }
    upserted++;
  }
  totalUpserted += upserted;

  if (upserted > 0) {
    try {
      totalValuations += await persistListingValuations(supabase, analyses);
    } catch (e) {
      console.warn("valuation persist", e instanceof Error ? e.message : String(e));
    }
    try {
      totalPublished += await publishAnalysisRowsToListings(supabase, analyses, {
        version,
        computedAt: batchStart,
      });
    } catch (e) {
      console.warn("publish listings", e instanceof Error ? e.message : String(e));
    }
  }

  console.log(
    `batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(todo.length / batchSize)} rows=${rows.length} upserted=${upserted}`
  );
}

console.log(
  JSON.stringify({
    backfill: "engine-v2",
    done: true,
    processed: todo.length,
    upserted: totalUpserted,
    published: totalPublished,
    valuations: totalValuations,
    failedBatches,
    remainingApprox: Math.max(0, pending.length - totalUpserted),
    ms: Date.now() - t0,
  })
);

if (totalUpserted > 0) {
  try {
    const { data: refreshed, error: refreshErr } = await supabase.rpc("refresh_feed_showcase");
    if (refreshErr) console.warn("refresh_feed_showcase:", refreshErr.message);
    else console.log("refresh_feed_showcase:", refreshed);
  } catch (e) {
    console.warn("refresh_feed_showcase skipped:", e instanceof Error ? e.message : e);
  }
}

process.exit(failedBatches > 0 && totalUpserted === 0 ? 1 : 0);
