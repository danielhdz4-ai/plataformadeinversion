/**
 * Envía URLs indexables del SEO programático a IndexNow (Bing/Yandex).
 *   node --env-file=.env.local scripts/ops/indexnow-programmatic.mjs [https://radarinversion.com]
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const BASE = (process.argv[2] ?? "https://radarinversion.com").replace(/\/$/, "");
const key = process.env.INDEXNOW_KEY?.trim();
if (!key) {
  console.error("Falta INDEXNOW_KEY en .env.local");
  process.exit(1);
}

const host = new URL(BASE).host;
const res = await fetch(`${BASE}/sitemap-programmatic.xml`);
if (!res.ok) {
  console.error("No se pudo leer sitemap-programmatic", res.status);
  process.exit(1);
}
const xml = await res.text();
const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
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