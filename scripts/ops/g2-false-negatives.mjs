/**
 * Auditoría de falsos negativos del criterio G2 (Prompt 23 follow-up §4).
 *
 * Base: listables activos que pasan filtros duros (precio, m², foto, renta, edad,
 * residencial, portal) = ~6.451. El G2 actual exige a la vez:
 *   discount_verified=true, engine_version='v2-shadow-0.4.2',
 *   data_confidence IN ('A','B') y needs_review=false.
 *
 * Descompone los rechazados en buckets para responder "¿qué parte son falsos
 * negativos?" (señal fuerte: score ≥ 60 y descuento > 0, con ≥ 3 comparables).
 *
 *   node --env-file=.env.local scripts/ops/g2-false-negatives.mjs
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const env = {};
for (const f of [".env.local", "apps/web/.env.local"]) {
  try {
    for (const line of readFileSync(join(root, f), "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  } catch {}
}
const ref = env.SUPABASE_PROJECT_REF ?? "bwxyskymbgyaidhubhnt";
const token = env.SUPABASE_ACCESS_TOKEN;
if (!token) {
  console.error("Falta SUPABASE_ACCESS_TOKEN en .env.local");
  process.exit(1);
}

async function sql(query) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`SQL ${res.status}: ${text.slice(0, 500)}`);
  return JSON.parse(text);
}

const SQL = `
with b as (
  select
    l.id,
    coalesce(a.discount_verified, l.opportunity_discount_verified, false) as vfy,
    (a.listing_id is not null) as has_a,
    coalesce(a.data_confidence, l.opportunity_data_confidence) as dc,
    coalesce(a.needs_review, l.opportunity_needs_review, false) as nr,
    coalesce(a.score_for_ranking, a.score_adjusted, a.score, l.opportunity_score)::int as sc,
    coalesce(a.discount_conservative_pct, a.discount_mid_pct, l.opportunity_discount_pct) as disc,
    a.valuation_n_comps as vc
  from public.listings l
  join public.listing_investment li on li.listing_id = l.id
  left join public.listing_analysis a
    on a.listing_id = l.id and a.engine_version = 'v2-shadow-0.4.2'
  where l.status = 'active' and l.operation = 'sale' and l.is_listable = true
    and l.price between 25000 and 600000 and coalesce(l.sqm, 0) >= 30
    and l.thumbnail_url is not null and length(trim(l.thumbnail_url)) >= 8
    and coalesce(li.rent_est, 0) >= 150
    and l.scraped_at >= now() - interval '120 days'
    and coalesce(l.property_kind, '') not in ('garaje','trastero','local','parking','oficina','nave','terreno')
    and coalesce(l.source_portal, '') <> '' and lower(trim(l.source_portal)) <> 'demo'
)
select
  case
    when not has_a then '0_sin_analysis'
    when not vfy and nr then '1_novfy_needsreview'
    when not vfy and not nr then '2_novfy_ok'
    when vfy and upper(coalesce(dc,'')) not in ('A','B') then '3_vfy_lowconf'
    when vfy and upper(coalesce(dc,'')) in ('A','B') and nr then '4_vfy_ab_needsreview'
    else '5_pasa_g2'
  end as bucket,
  count(*)::int as n,
  count(*) filter (where sc >= 60 and disc > 0)::int as strong,
  count(*) filter (where sc >= 60 and disc > 0 and coalesce(vc, 0) >= 3)::int as strong_comps3
from b
group by 1
order by 1;
`;

const rows = await sql(SQL);
console.table(rows);
const total = rows.reduce((a, r) => a + Number(r.n), 0);
const pass = Number(rows.find((r) => r.bucket === "5_pasa_g2")?.n ?? 0);
const rejected = total - pass;
const noAnalysis = Number(rows.find((r) => r.bucket === "0_sin_analysis")?.n ?? 0);
const analyzedRejected = rejected - noAnalysis;
const strong = rows
  .filter((r) => r.bucket !== "5_pasa_g2" && r.bucket !== "0_sin_analysis")
  .reduce((a, r) => a + Number(r.strong_comps3), 0);
console.log({
  base: total,
  pass_g2: pass,
  rejected,
  no_analysis: noAnalysis,
  analyzed_rejected: analyzedRejected,
  strong_false_negatives: strong,
  strong_share_of_analyzed_rejected: analyzedRejected
    ? `${((strong / analyzedRejected) * 100).toFixed(1)}%`
    : null,
});
