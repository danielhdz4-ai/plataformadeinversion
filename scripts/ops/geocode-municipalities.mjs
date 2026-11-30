// Centroides de municipios vía Nominatim con rate-limit estricto (1 req/s) y caché a disco.
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const OUT = "apps/web/lib/scraper-runtime/scrapers/data/municipios-centroides.json";
const cache = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const res = await fetch(
  "https://nominatim.openstreetmap.org/search?q=&format=json&limit=1&countrycodes=es",
  { headers: { "User-Agent": "plataformadeinversion/1.0" } }
);
console.log("probe", res.status);

// Lista de municipios pendientes
const { readFileSync: rf } = await import("node:fs");
const env = Object.fromEntries(
  rf("apps/web/.env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    })
);
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;
const r = await fetch(
  `${url}/rest/v1/listings?select=city&status=eq.active&operation=eq.sale&postal_code=is.null&limit=5000`,
  { headers: { apikey: key, Authorization: `Bearer ${key}` } }
);
const rows = await r.json();
const cities = [...new Set(rows.map((x) => x.city).filter(Boolean))].filter((c) => !cache[c]);
console.log("municipios pendientes", cities.length);

let ok = 0;
for (const city of cities.slice(0, 400)) {
  const q = `${city}, España`;
  try {
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1&countrycodes=es&addressdetails=1`,
      { headers: { "User-Agent": "plataformadeinversion/1.0 (info@radarinversion.com)" } }
    );
    if (resp.status !== 200) {
      await sleep(3000);
      continue;
    }
    const data = await resp.json();
    const hit = data?.[0];
    if (hit) {
      cache[city] = {
        lat: Number(hit.lat),
        lon: Number(hit.lon),
        postalCode: hit.address?.postcode ?? null,
      };
      ok++;
    } else {
      cache[city] = null;
    }
  } catch {
    /* siguiente */
  }
  await sleep(1100);
}
writeFileSync(OUT, JSON.stringify(cache, null, 0));
console.log("geocodificados", ok, "total cache", Object.keys(cache).length);
