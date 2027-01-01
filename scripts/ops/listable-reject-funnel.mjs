/**
 * Embudo de rechazo del escaparate (Prompt 23 §6) + último run por portal.
 *
 * De los listables activos (is_listable) y los verificados G2 a las filas del escaparate
 * (feed_showcase): cuántos descarta cada criterio, en orden. Solo consultas agregadas
 * (nunca `select *`). Ejecuta con la Management API de Supabase (SUPABASE_ACCESS_TOKEN).
 *
 *   node --env-file=.env.local scripts/ops/listable-reject-funnel.mjs
 *   node scripts/ops/listable-reject-funnel.mjs --json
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
  } catch {}
  return out;
}
const env = {
  ...loadEnv(join(root, ".env.local")),
  ...loadEnv(join(root, "apps/web/.env.local")),
  ...process.env,
};
const token = env.SUPABASE_ACCESS_TOKEN;
const ref = env.SUPABASE_PROJECT_REF ?? "bwxyskymbgyaidhubhnt";

async function sql(query) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  const text = await res.text();
  if (res.status >= 300) throw new Error(`SQL ${res.status}: ${text.slice(0, 400)}`);
  return JSON.parse(text);
}

async function funnelViaRpc() {
  const { createClient } = await import("@supabase/supabase-js");
  const url = env.NEXT_PUBLIC_SUPABASE_URL ?? env.SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await sb.rpc("showcase_listable_funnel");
  if (error) return null;
  return [data];
}

// 1) Embudo secuencial (mismos criterios que refresh_feed_showcase v13, en orden).
let funnelRows;
try {
  funnelRows = await sql(`
with base as (
  select
    l.id, l.price, l.sqm, l.bedrooms, l.city, l.thumbnail_url, l.property_kind,
    l.scraped_at, l.source_portal, l.opportunity_score, l.opportunity_discount_verified,
    l.is_listable,
    coalesce(a.discount_verified, l.opportunity_discount_verified, false) as vfy,
    coalesce(a.engine_version, l.opportunity_engine_version, '') as engine_ver,
    coalesce(a.data_confidence, l.opportunity_data_confidence) as data_conf,
    coalesce(a.needs_review, l.opportunity_needs_review, false) as needs_rev,
    coalesce(a.score_for_ranking, a.score_adjusted, a.score, l.opportunity_score)::int as esc,
    coalesce(a.discount_conservative_pct, a.discount_mid_pct, l.opportunity_discount_pct) as disc,
    li.rent_est, coalesce(li.comparables_count, 0) as cc,
    case when l.price > 0 and coalesce(li.rent_est, 0) > 0
      then round(((li.rent_est * 12) / l.price * 100)::numeric, 2) else null end as roi
  from public.listings l
  join public.listing_investment li on li.listing_id = l.id
  left join public.listing_analysis a
    on a.listing_id = l.id and a.engine_version = 'v2-shadow-0.4.2'
  where l.status = 'active' and l.operation = 'sale' and l.is_listable = true
)
select
  count(*)::int as listables,
  count(*) filter (where price between 25000 and 600000)::int as after_price,
  count(*) filter (where price between 25000 and 600000 and coalesce(sqm,0) >= 30)::int as after_sqm,
  count(*) filter (where price between 25000 and 600000 and coalesce(sqm,0) >= 30
    and thumbnail_url is not null and length(trim(thumbnail_url)) >= 8)::int as after_thumb,
  count(*) filter (where price between 25000 and 600000 and coalesce(sqm,0) >= 30
    and thumbnail_url is not null and length(trim(thumbnail_url)) >= 8
    and coalesce(rent_est,0) >= 150)::int as after_rent,
  count(*) filter (where price between 25000 and 600000 and coalesce(sqm,0) >= 30
    and thumbnail_url is not null and length(trim(thumbnail_url)) >= 8
    and coalesce(rent_est,0) >= 150 and scraped_at >= now() - interval '120 days')::int as after_age,
  count(*) filter (where price between 25000 and 600000 and coalesce(sqm,0) >= 30
    and thumbnail_url is not null and length(trim(thumbnail_url)) >= 8
    and coalesce(rent_est,0) >= 150 and scraped_at >= now() - interval '120 days'
    and coalesce(property_kind,'') not in ('garaje','trastero','local','parking','oficina','nave','terreno')
    and coalesce(source_portal,'') <> '' and lower(trim(source_portal)) <> 'demo')::int as after_res_kind,
  count(*) filter (where price between 25000 and 600000 and coalesce(sqm,0) >= 30
    and thumbnail_url is not null and length(trim(thumbnail_url)) >= 8
    and coalesce(rent_est,0) >= 150 and scraped_at >= now() - interval '120 days'
    and coalesce(property_kind,'') not in ('garaje','trastero','local','parking','oficina','nave','terreno')
    and coalesce(source_portal,'') <> '' and lower(trim(source_portal)) <> 'demo'
    and vfy and engine_ver = 'v2-shadow-0.4.2' and upper(coalesce(data_conf,'')) in ('A','B')
    and needs_rev = false)::int as after_g2_verified,
  count(*) filter (where price between 25000 and 600000 and coalesce(sqm,0) >= 30
    and thumbnail_url is not null and length(trim(thumbnail_url)) >= 8
    and coalesce(rent_est,0) >= 150 and scraped_at >= now() - interval '120 days'
    and coalesce(property_kind,'') not in ('garaje','trastero','local','parking','oficina','nave','terreno')
    and coalesce(source_portal,'') <> '' and lower(trim(source_portal)) <> 'demo'
    and vfy and engine_ver = 'v2-shadow-0.4.2' and upper(coalesce(data_conf,'')) in ('A','B')
    and needs_rev = false and esc >= 60)::int as after_score60,
  count(*) filter (where price between 25000 and 600000 and coalesce(sqm,0) >= 30
    and thumbnail_url is not null and length(trim(thumbnail_url)) >= 8
    and coalesce(rent_est,0) >= 150 and scraped_at >= now() - interval '120 days'
    and coalesce(property_kind,'') not in ('garaje','trastero','local','parking','oficina','nave','terreno')
    and coalesce(source_portal,'') <> '' and lower(trim(source_portal)) <> 'demo'
    and vfy and engine_ver = 'v2-shadow-0.4.2' and upper(coalesce(data_conf,'')) in ('A','B')
    and needs_rev = false and esc >= 60
    and roi is not null and roi > 0 and abs(roi - 7.8) >= 0.05)::int as after_roi_real
from base`);
} catch (mgmtErr) {
  const rpc = await funnelViaRpc();
  if (!rpc) throw mgmtErr;
  console.warn("Management API SQL no disponible; usando RPC showcase_listable_funnel");
  funnelRows = rpc;
}

// 2) Showcase final + mapeo a las filas de feed_showcase.
const showcase = await sql(`select count(*)::int as showcase, max(rank)::int as max_rank from public.feed_showcase`).catch(
  async () => {
    const { createClient } = await import("@supabase/supabase-js");
    const sb = createClient(
      env.NEXT_PUBLIC_SUPABASE_URL ?? env.SUPABASE_URL,
      env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
    const { count } = await sb.from("feed_showcase").select("*", { count: "exact", head: true });
    return [{ showcase: count ?? 0, max_rank: null }];
  }
);
const meta = await sql(`select showcase_count, listable_count, verified_count from public.feed_showcase_meta where id = 1`);
const verifiedCatalog = await sql(`
  select
    count(*) filter (where opportunity_discount_verified is true)::int as is_opportunity_verified,
    count(*) filter (where opportunity_score >= 60)::int as score60,
    count(*) filter (where opportunity_discount_verified is true and opportunity_score >= 60)::int as verified_and_score60
  from public.listings where status = 'active' and operation = 'sale' and is_listable = true`);

// 3) Último run y anuncios nuevos válidos por portal (Solvia, Altamira, Servihabitat, Kelify, Fotocasa).
const portals = ["solvia", "altamira", "servihabitat", "kelify", "fotocasa"];
const perPortal = await sql(`
  select source_portal,
    count(*) filter (where status = 'active' and operation = 'sale')::int as active_sale,
    count(*) filter (where status = 'active' and operation = 'sale' and scraped_at >= now() - interval '24 hours')::int as new_24h,
    count(*) filter (where status = 'active' and operation = 'sale' and scraped_at >= now() - interval '7 days')::int as new_7d,
    count(*) filter (where status = 'active' and operation = 'sale' and is_listable = true)::int as listable,
    max(scraped_at)::text as ultimo_scrapeo
  from public.listings
  where source_portal in (${portals.map((p) => `'${p}'`).join(",")})
  group by source_portal
  order by source_portal`);
const lastRuns = await sql(`
  select source, status, max(started_at)::text as iniciado, max(finished_at)::text as finalizado, sum(listings_inserted)::int as insertados
  from public.scrape_runs
  where source in (${portals.map((p) => `'${p}'`).join(",")})
  group by source, status
  order by source, status`);

const f = funnelRows[0] ?? {};
const steps = [
  ["Listables activos venta (is_listable)", f.listables],
  ["Precio 25–600 k€", f.after_price],
  ["m² ≥ 30", f.after_sqm],
  ["Thumbnail real", f.after_thumb],
  ["Renta ≥ 150 €/mes", f.after_rent],
  ["Scrapeado ≤ 120 días", f.after_age],
  ["Residencial + portal válido", f.after_res_kind],
  ["G2 verificado (A/B, v2-shadow, desc. verificado, sin needs_review)", f.after_g2_verified],
  ["Score ≥ 60", f.after_score60],
  ["ROI real (≠ techo 7,8 %)", f.after_roi_real],
  ["Showcase final v13 (dedupe firma + tope 20/ciudad top100)", showcase[0]?.showcase],
];

if (process.argv.includes("--json")) {
  console.log(
    JSON.stringify({ funnel: f, steps, showcase, meta, verifiedCatalog, perPortal, lastRuns }, null, 2)
  );
} else {
  console.log("=== EMBUDO DE RECHAZO (listables → escaparate) ===");
  let prev = null;
  for (const [label, n] of steps) {
    const dropped = prev == null ? "" : `  (−${prev - n})`;
    console.log(`${String(n).padStart(6)}  ${label}${dropped}`);
    prev = n;
  }
  console.log("\n=== VERIFICADOS EN CATÁLOGO ===");
  console.log(JSON.stringify(verifiedCatalog[0], null, 2));
  console.log("\n=== ÚLTIMO RUN / ANUNCIOS VÁLIDOS POR PORTAL ===");
  console.table(perPortal);
  console.log("\n=== SCRAPE_RUNS (agregado) ===");
  console.table(lastRuns);
}
