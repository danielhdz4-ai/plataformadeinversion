/**
 * Envía URLs indexables del SEO programático a IndexNow (Bing/Yandex).
 *   node --env-file=.env.local scripts/ops/indexnow-programmatic.mjs [https://radarinversion.com]
 */
const BASE = (process.argv[2] ?? "https://radarinversion.com").replace(/\/$/, "");
const key = process.env.INDEXNOW_KEY?.trim();
if (!key) {
  console.error("Falta INDEXNOW_KEY en .env.local");
  process.exit(1);
}

const host = new URL(BASE).host;

async function locsFromSitemap(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} → ${res.status}`);
  const xml = await res.text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (xml.includes("<sitemapindex")) {
    const nested = [];
    for (const child of locs) {
      nested.push(...(await locsFromSitemap(child)));
    }
    return nested;
  }
  return locs;
}

let locs;
try {
  locs = await locsFromSitemap(`${BASE}/sitemap-programmatic.xml`);
} catch (e) {
  console.error("No se pudo leer sitemap programático", e.message);
  process.exit(1);
}
if (!locs.length) {
  console.log("0 URLs programáticas");
  process.exit(0);
}

const batch = locs.slice(0, 10_000);
const ping = await fetch("https://api.indexnow.org/IndexNow", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    host,
    key,
    keyLocation: `${BASE}/${key}.txt`,
    urlList: batch,
  }),
});
console.log("IndexNow", ping.status, batch.length, "URLs");