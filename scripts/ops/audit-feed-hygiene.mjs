/** Auditoría de higiene del feed: operación, demo, valoraciones imposibles. */
import fs from "node:fs";

const env = fs
  .readFileSync(".env.local", "utf8")
  .split(/\r?\n/)
  .reduce((a, l) => {
    const i = l.indexOf("=");
    if (i > 0) a[l.slice(0, i).trim()] = l.slice(i + 1).trim().replace(/^['"]|['"]$/g, "");
    return a;
  }, {});

const U = env.NEXT_PUBLIC_SUPABASE_URL;
const K = env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: K, authorization: "Bearer " + K };

const count = (path) =>
  fetch(`${U}/rest/v1/${path}`, { headers: { ...H, prefer: "count=exact", range: "0-0" } }).then(
    (r) => r.headers.get("content-range")
  );

const query = async (path) => {
  const r = await fetch(`${U}/rest/v1/${path}`, { headers: H });
  return r.json();
};

const out = {};
out.total = await count("listings?select=id");
out.operation = {};
for (const op of ["sale", "rent"]) {
  out.operation[op] = await count(`listings?select=id&operation=eq.${op}`);
}
out.demo = await count("listings?select=id&source_portal=eq.demo");
out.syn = await count("listings?select=id&is_synthetic=eq.true");
out.rentTitled = await count(
  "listings?select=id&operation=eq.sale&title=ilike.*alquiler%20demo*"
);
out.rentWords = await count("listings?select=id&operation=eq.sale&title=ilike.*%20en%20alquiler*");

const opp = await query(
  "listings?select=id,price,sqm,postal_code,opportunity_valuation_mid,opportunity_discount_pct&is_opportunity=eq.true&limit=2000"
);
let nullSqm = 0;
let crazy = 0;
let noCp = 0;
for (const o of opp) {
  const mid = o.opportunity_valuation_mid;
  const p = o.price;
  if (!o.sqm) nullSqm++;
  if (!o.postal_code) noCp++;
  if (mid && p && (mid > p * 2.2 || mid < p * 0.4)) crazy++;
}
out.oportunidades = {
  muestra: opp.length,
  sinSqm: nullSqm,
  sinCp: noCp,
  valoracionDisparatada: crazy,
};

const notary = await query("notary_stats?select=postal_code,period,es_estimado&limit=300");
out.notary = {
  total: notary.length,
  periodos: [...new Set(notary.map((x) => x.period))],
  estimados: notary.filter((x) => x.es_estimado).length,
  provincias: [...new Set(notary.map((x) => x.postal_code.slice(0, 2)))].sort(),
};

console.log(JSON.stringify(out, null, 1));
