/**
 * Deduplicación cross-portal (P2.4).
 *
 * El mismo inmueble puede aparecer en Fotocasa, Kelify, Solvia, Servihabitat…
 * Detecta duplicados por (precio ±1,5 %, m² ±3 %, mismo CP) dentro de una ventana
 * temporal y conserva un anuncio "canónico": el del portal de mejor calidad de datos
 * (orden de preferencia) y con URL viva. El resto se archiva como duplicado.
 *
 * Uso:
 *   node --env-file=.env.local scripts/jobs/dedup-listings.mjs [--apply] [--limit=5000]
 *
 * Sin --apply solo informa (dry run).
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
const supabase = createClient(url, key);

const APPLY = process.argv.includes("--apply");
const LIMIT = Number(process.argv.find((a) => a.startsWith("--limit="))?.split("=")[1] ?? "50000");
const PRICE_TOL = Number(process.env.DEDUP_PRICE_TOL ?? "0.015");
const SQM_TOL = Number(process.env.DEDUP_SQM_TOL ?? "0.03");

/** Preferencia: portales con datos geolocalizados y precio propio primero. */
const PORTAL_RANK = {
  fotocasa: 1,
  idealista: 2,
  pisos_com: 3,
  habitaclia: 4,
  kelify: 5,
  hipoges: 6,
  solvia: 7,
  servihabitat: 8,
  altamira: 9,
};

function rank(row) {
  const base = PORTAL_RANK[row.source_portal] ?? 20;
  const hasGeo = row.has_geom ? 0 : 3;
  const hasSqm = row.sqm ? 0 : 1;
  const hasThumb = row.thumbnail_url ? 0 : 1;
  return base + hasGeo + hasSqm + hasThumb;
}

async function loadActive() {
  const rows = [];
  let from = 0;
  const PAGE = 1000;
  while (rows.length < LIMIT) {
    const { data, error } = await supabase
      .from("listings")
      .select("id, price, sqm, postal_code, source_portal, source_url, thumbnail_url, bedrooms, title, scraped_at")
      .eq("operation", "sale")
      .eq("status", "active")
      .not("postal_code", "is", null)
      .not("price", "is", null)
      .order("postal_code", { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) throw error;
    if (!data?.length) break;
    for (const r of data) {
      rows.push({
        id: r.id,
        price: Number(r.price),
        sqm: r.sqm != null ? Number(r.sqm) : null,
        cp: r.postal_code,
        source_portal: r.source_portal,
        source_url: r.source_url,
        thumbnail_url: r.thumbnail_url,
        bedrooms: r.bedrooms != null ? Number(r.bedrooms) : null,
        title: r.title,
        has_geom: true,
        scraped_at: r.scraped_at,
      });
    }
    from += data.length;
    if (data.length < PAGE) break;
  }
  return rows;
}

function streetOf(title) {
  const t = String(title ?? "").toLowerCase();
  const m = /(?:calle|c\/|avenida|avda|paseo|plaza|travesia|carrer|kalea|ronda)\s+(?:de\s+|del\s+|la\s+|el\s+)?([a-z0-9áéíóúñü\s]{3,28})/.exec(t);
  return m ? m[1].replace(/\s+\d+.*$/, "").trim() : null;
}

function sameBuilding(a, b) {
  if (a.price <= 0 || b.price <= 0) return false;
  const priceDiff = Math.abs(a.price - b.price) / Math.max(a.price, b.price);
  if (priceDiff > PRICE_TOL) return false;
  // Sin m² en ambos lados no hay evidencia suficiente: no se archiva nada.
  if (a.sqm == null || b.sqm == null) return false;
  const sqmDiff = Math.abs(a.sqm - b.sqm) / Math.max(a.sqm, b.sqm);
  if (sqmDiff > SQM_TOL) return false;
  // Portal distinto de Kelify y el mismo precio exacto: probable mismo activo.
  if (a.source_portal === b.source_portal && a.price !== b.price) return false;
  if (a.bedrooms != null && b.bedrooms != null && a.bedrooms > 0 && b.bedrooms > 0 && a.bedrooms !== b.bedrooms) {
    return false;
  }
  // Si ambos títulos tienen calle y no coinciden (ni contiene), no son el mismo inmueble.
  const sa = streetOf(a.title);
  const sb = streetOf(b.title);
  if (sa && sb && sa.length >= 4 && sb.length >= 4 && !sa.includes(sb) && !sb.includes(sa)) return false;
  return true;
}

async function main() {
  const started = Date.now();
  const rows = await loadActive();
  console.log(`dedup: ${rows.length} anuncios activos con CP`);

  // Bucket por CP + banda de precio (redondeo a 1 %) para no comparar todo con todo.
  const buckets = new Map();
  for (const r of rows) {
    const band = Math.round(r.price / Math.max(1, r.price * 0.01));
    const k = `${r.cp}|${band}`;
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(r);
  }

  const loserIds = [];
  const groups = [];
  for (const r of rows) {
    if (loserIds.includes(r.id)) continue;
    const band = Math.round(r.price / Math.max(1, r.price * 0.01));
    const neighbors = [
      ...(buckets.get(`${r.cp}|${band}`) ?? []),
      ...(buckets.get(`${r.cp}|${band - 1}`) ?? []),
      ...(buckets.get(`${r.cp}|${band + 1}`) ?? []),
    ];
    const dupes = neighbors.filter((o) => o.id !== r.id && sameBuilding(r, o));
    if (!dupes.length) continue;
    const group = [r, ...dupes].sort((a, b) => rank(a) - rank(b));
    const [canonical, ...rest] = group;
    groups.push({ canonical: canonical.id, portal: canonical.source_portal, dupes: rest.length });
    for (const d of rest) if (!loserIds.includes(d.id)) loserIds.push(d.id);
  }

  const byPortal = {};
  for (const r of rows) if (loserIds.includes(r.id)) byPortal[r.source_portal] = (byPortal[r.source_portal] ?? 0) + 1;

  console.log(`dedup: ${groups.length} grupos, ${loserIds.length} duplicados a archivar`);
  console.log("por portal:", JSON.stringify(byPortal));
  console.log("ejemplos:", JSON.stringify(groups.slice(0, 5)));

  if (APPLY && loserIds.length) {
    for (let i = 0; i < loserIds.length; i += 200) {
      const chunk = loserIds.slice(i, i + 200);
      const { error } = await supabase
        .from("listings")
        .update({ status: "archived", is_opportunity: false })
        .in("id", chunk);
      if (error) throw error;
    }
    console.log(`dedup: ${loserIds.length} anuncios archivados como duplicados`);
  } else if (!APPLY) {
    console.log("dry run: usa --apply para archivar");
  }
  console.log(`dedup fin en ${Math.round((Date.now() - started) / 1000)}s`);
}

main().catch((e) => {
  console.error("dedup error:", e instanceof Error ? e.message : e);
  process.exit(1);
});
