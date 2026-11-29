/** Mide de verdad el cuello de botella de /api/opportunities en producción. */
import fs from "node:fs";

const env = Object.fromEntries(
  fs
    .readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("="))
    .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()])
);
const URL_ = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: KEY, authorization: `Bearer ${KEY}` };

async function timed(label, fn) {
  const t0 = Date.now();
  const out = await fn();
  console.log(`${label}: ${Date.now() - t0} ms`, out ?? "");
  return Date.now() - t0;
}

// 1) ¿Cuánto tarda la consulta base de candidatos?
const fresh = new Date(Date.now() - 14 * 86400000).toISOString();
await timed("listings candidatos (200)", async () => {
  const r = await fetch(
    `${URL_}/rest/v1/listings?select=id,price,sqm,title,postal_code,city,source_portal,scraped_at,property_kind&status=eq.active&operation=eq.sale&scraped_at=gte.${fresh}&price=gte.40000&price=lte.600000&sqm=gte.30&order=scraped_at.desc&limit=200`,
    { headers: H }
  );
  const j = await r.json();
  return `filas=${j.length}`;
});

// 2) ¿Cuánto cuesta un batch de summaries (notariado + índice + comparables)?
const sample = await (
  await fetch(
    `${URL_}/rest/v1/listings?select=id,price,sqm,postal_code,city&status=eq.active&operation=eq.sale&sqm=gte.30&limit=40`,
    { headers: H }
  )
).json();
const cps = [...new Set(sample.map((s) => s.postal_code).filter(Boolean))];
await timed(`notary_stats para ${cps.length} CP`, async () => {
  const r = await fetch(
    `${URL_}/rest/v1/notary_stats?select=postal_code,price_m2&postal_code=in.(${cps.join(",")})`,
    { headers: H }
  );
  const j = await r.json();
  return `filas=${j.length}`;
});

// 3) Tamaño del JSON de summaries que la API devuelve por item.
await timed("listings_pins_by_ids (200)", async () => {
  const ids = sample.map((s) => s.id);
  const r = await fetch(`${URL_}/rest/v1/rpc/listings_pins_by_ids`, {
    method: "POST",
    headers: { ...H, "content-type": "application/json" },
    body: JSON.stringify({ ids }),
  });
  const j = await r.json();
  return `pins=${j.length}`;
});
