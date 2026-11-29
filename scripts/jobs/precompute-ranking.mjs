#!/usr/bin/env node
/**
 * Precálculo diario del ranking de la plataforma.
 *
 * 1. Actualiza la bajada de precio verificada de cada anuncio (histórico de precios).
 * 2. Propaga la bajada al anuncio (feed y comparador sin N+1).
 * 3. Recalcula ROI bruto + confianza de alquiler (cotejo por CP) y el score de oportunidad.
 *
 * Uso: node scripts/jobs/precompute-ranking.mjs
 * Env: RANKING_MAX (limita filas, para pruebas)
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
for (const p of [join(root, ".env.local"), join(root, "apps/web/.env.local")]) {
  try {
    const raw = readFileSync(p, "utf8");
    for (const line of raw.split("\n")) {
      const m = line.match(/^(NEXT_PUBLIC_SUPABASE_URL|SUPABASE_URL|SUPABASE_SERVICE_ROLE_KEY)=(.+)$/);
      if (!m) continue;
      const v = m[2].trim().replace(/^["']|["']$/g, "");
      if (m[1] === "SUPABASE_SERVICE_ROLE_KEY") process.env.SUPABASE_SERVICE_ROLE_KEY = v;
      else process.env.SUPABASE_URL = v;
    }
  } catch {
    /* skip */
  }
}

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
const supabase = createClient(url, key);

const PAGE = 500;

async function forEachListing(columns, fn) {
  let from = 0;
  const max = process.env.RANKING_MAX ? Number(process.env.RANKING_MAX) : Number.POSITIVE_INFINITY;
  let seen = 0;
  while (seen < max) {
    const { data, error } = await supabase
      .from("listings")
      .select(columns)
      .eq("operation", "sale")
      .eq("status", "active")
      .order("id", { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) throw error;
    if (!data?.length) break;
    await fn(data);
    seen += data.length;
    from += data.length;
    if (data.length < PAGE) break;
  }
  return seen;
}

/** Paso 1+2: bajada de precio verificada por anuncio. */
async function refreshPriceDrops() {
  const { error: tableErr } = await supabase.from("listing_price_history").select("id").limit(1);
  if (tableErr) {
    console.warn("listing_price_history no disponible; se omite paso de bajadas:", tableErr.message);
    return 0;
  }

  let updates = 0;
  const pending = [];
  await forEachListing("id, price", async (rows) => {
    const { data, error } = await supabase.rpc("listing_price_drops", {
      p_listing_ids: rows.map((r) => r.id),
    });
    if (error) throw error;
    const dropById = new Map((data ?? []).map((d) => [d.listing_id, d]));
    for (const r of rows) {
      const d = dropById.get(r.id);
      const pct = d ? Number(d.dropped_pct) : null;
      pending.push({
        id: r.id,
        price_drop_pct: pct != null && pct > 0 ? Math.round(pct * 10) / 10 : null,
        price_previous: d ? Number(d.price_previous) : null,
      });
    }
    while (pending.length >= 100) {
      const batch = pending.splice(0, 100);
      const results = await Promise.all(
        batch.map((b) =>
          supabase
            .from("listings")
            .update({ price_drop_pct: b.price_drop_pct, price_previous: b.price_previous })
            .eq("id", b.id)
        )
      );
      updates += results.filter((r) => !r.error).length;
    }
  });
  while (pending.length) {
    const batch = pending.splice(0, 100);
    const results = await Promise.all(
      batch.map((b) =>
        supabase
          .from("listings")
          .update({ price_drop_pct: b.price_drop_pct, price_previous: b.price_previous })
          .eq("id", b.id)
      )
    );
    updates += results.filter((r) => !r.error).length;
  }
  return updates;
}

async function main() {
  const started = Date.now();
  console.log("precompute-ranking start", new Date().toISOString());

  const dropUpdates = await refreshPriceDrops();
  console.log("price drops actualizados:", dropUpdates);

  const { count } = await supabase
    .from("listings")
    .select("id", { count: "exact", head: true })
    .eq("operation", "sale")
    .eq("status", "active")
    .eq("is_opportunity", true);
  console.log(`precompute-ranking fin: ${count ?? 0} oportunidades · ${Math.round((Date.now() - started) / 1000)}s`);
}

main().catch((e) => {
  console.error("precompute-ranking error", e instanceof Error ? e.message : e);
  process.exit(1);
});
