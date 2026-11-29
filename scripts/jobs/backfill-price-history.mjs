/**
 * Backfill del historial de precios.
 *
 * Modo A (sin cambios en anuncios vivos): rellena `listing_price_history` con el
 * precio actual de todos los activos que aún no tienen punto.
 *
 * Modo B (`--refresh`): vuelve a consultar cada anuncio en su portal para detectar
 * el precio vigente. Si difiere del guardado, actualiza `listings.price` y deja el
 * punto anterior + el nuevo en el historial → bajadas reales visibles.
 *
 * Uso:
 *   node scripts/jobs/backfill-price-history.mjs [--refresh] [--limit=200] [--portal=solvia]
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { recordListingPrices } from "../scrapers/lib/listing-price-history.mjs";

function loadEnv() {
  try {
    const txt = readFileSync(resolve(process.cwd(), ".env.local"), "utf8");
    for (const line of txt.split(/\r?\n/)) {
      const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch {
    /* env ya exportado */
  }
}
loadEnv();

const args = process.argv.slice(2);
const refresh = args.includes("--refresh");
const limitArg = args.find((a) => a.startsWith("--limit="));
// 0 (por defecto) = sin tope: recorre todo el inventario activo.
const limit = limitArg ? Number(limitArg.split("=")[1]) : 0;
const portalArg = args.find((a) => a.startsWith("--portal="));
const portal = portalArg?.split("=")[1] ?? null;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
const supabase = createClient(url, key, { auth: { persistSession: false } });

async function seedFromCurrent() {
  const pageSize = 500;
  let total = 0;
  let scanned = 0;
  let from = 0;
  for (;;) {
    let q = supabase
      .from("listings")
      .select("id, price")
      .eq("status", "active")
      .gt("price", 0)
      .order("id")
      .range(from, from + pageSize - 1);
    if (portal) q = q.eq("source_portal", portal);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    if (!data?.length) break;
    scanned += data.length;
    from += data.length;
    // force: el primer punto se siembra aunque no exista un precio previo.
    total += await recordListingPrices(data, new Date(), { force: true });
    if (limit && scanned >= limit) break;
    if (scanned % 5000 === 0) console.log(`[seed] ${scanned} revisados · ${total} puntos`);
  }
  console.log(`[seed] ${scanned} anuncios revisados · puntos de historial creados: ${total}`);
}

const EXTRACTORS = {
  solvia: (html) => {
    const m = /"precio"\s*:\s*(\d{4,9})/.exec(html) || /"price"\s*:\s*(\d{4,9})/.exec(html);
    return m ? Number(m[1]) : null;
  },
  hipoges: (html) => {
    const m = /"precio"\s*:\s*(\d{4,9})|data-precio="(\d{4,9})"/.exec(html);
    return m ? Number(m[1] ?? m[2]) : null;
  },
  pisos_com: (html) => {
    const m = /"price"\s*:\s*\{[^}]*"amount"\s*:\s*"?(\d{4,10})/.exec(html);
    return m ? Number(m[1]) : null;
  },
  fotocasa: (html) => {
    const m = /"price"\s*:\s*(\d{4,10})/.exec(html);
    return m ? Number(m[1]) : null;
  },
  habitaclia: (html) => {
    const m = /"price"\s*:\s*"?(\d{4,10})/.exec(html);
    return m ? Number(m[1]) : null;
  },
  kelify: (html) => {
    const m = /"price"\s*:\s*"?(\d{4,10})/.exec(html);
    return m ? Number(m[1]) : null;
  },
  idealista: (html) => {
    const m = /"price"\s*:\s*\{[^}]*"amount"\s*:\s*(\d{4,10})/.exec(html);
    return m ? Number(m[1]) : null;
  },
};

async function fetchLivePrice(sourceUrl, extractor) {
  const res = await fetch(sourceUrl, {
    headers: {
      "user-agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125 Safari/537.36",
      accept: "text/html,application/xhtml+xml",
    },
    redirect: "follow",
  });
  if (!res.ok) return null;
  const html = (await res.text()).slice(0, 800_000);
  const p = extractor(html);
  return Number.isFinite(p) && p >= 15_000 && p <= 60_000_000 ? p : null;
}

async function refreshLive() {
  const portals = portal ? [portal] : Object.keys(EXTRACTORS);
  const { data: listings, error } = await supabase
    .from("listings")
    .select("id, price, source_portal, source_url")
    .eq("status", "active")
    .in("source_portal", portals)
    .not("source_url", "is", null)
    .gt("price", 0)
    .limit(limit);
  if (error) throw new Error(error.message);

  let checked = 0;
  let changed = 0;
  let drops = 0;
  const changedRows = [];

  for (const l of listings ?? []) {
    const extractor = EXTRACTORS[l.source_portal];
    if (!extractor) continue;
    checked++;
    try {
      const live = await fetchLivePrice(l.source_url, extractor);
      if (live == null) continue;
      if (live === Number(l.price)) continue;
      const pct = ((Number(l.price) - live) / Number(l.price)) * 100;
      if (Math.abs(pct) < 0.5) continue;
      const now = Date.now();
      // Punto del precio anterior (si no existía) para tener con qué comparar.
      // Fechas distintas para que ambos puntos coexistan con el índice diario.
      await supabase
        .from("listing_price_history")
        .insert({ listing_id: l.id, price: Number(l.price), recorded_at: new Date(now - 60000).toISOString() });
      await supabase
        .from("listing_price_history")
        .insert({ listing_id: l.id, price: live, recorded_at: new Date(now).toISOString() });
      await supabase.from("listings").update({ price: live }).eq("id", l.id);
      changed++;
      if (live < Number(l.price)) drops++;
      changedRows.push(`${l.source_portal} ${l.id}: ${l.price} → ${live} (${pct.toFixed(1)} %)`);
    } catch {
      /* seguir con el siguiente */
    }
  }
  console.log(`[refresh] revisados ${checked}, cambios ${changed}, bajadas ${drops}`);
  for (const line of changedRows.slice(0, 40)) console.log("  ·", line);
}

if (refresh) await refreshLive();
else await seedFromCurrent();
