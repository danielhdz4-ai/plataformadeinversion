/**
 * Perfil de tiempos de carga: qué tarda en /app/explorar (y endpoints de zona).
 * Mide TTFB, primera respuesta de API y momento en que hay tarjetas.
 */
import { chromium } from "playwright";

const BASE = process.argv[2] ?? "https://radarinversion.com";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const marks = [];
const t0 = Date.now();
page.on("requestfinished", async (req) => {
  const u = req.url();
  if (!u.includes("/api/")) return;
  const res = await req.response();
  if (!res) return;
  const timing = req.timing();
  marks.push({
    t: Date.now() - t0,
    api: u.replace(BASE, "").split("?")[0],
    status: res.status(),
    ms: Math.round(timing.responseEnd),
  });
});
page.on("response", (r) => {
  const u = r.url();
  if (u.includes("/api/opportunities/zone") || u.includes("/api/map/")) {
    marks.push({ t: Date.now() - t0, note: "resp " + u.replace(BASE, "").split("?")[0], status: r.status() });
  }
});

await page.goto(`${BASE}/app/explorar?cp=41001`, { waitUntil: "domcontentloaded", timeout: 60000 });
const domReady = Date.now() - t0;

let firstCard = null;
for (let i = 0; i < 60; i++) {
  const n = await page.evaluate(() => document.querySelectorAll('a[href*="/app/listings/"]').length);
  if (n > 0) {
    firstCard = Date.now() - t0;
    break;
  }
  await page.waitForTimeout(250);
}

console.log(`DOM listo         ${domReady} ms`);
console.log(`primera tarjeta   ${firstCard ?? ">15s"} ms`);
const zone = marks.filter((m) => m.api.includes("zone") || m.note);
for (const m of zone.slice(0, 6)) console.log(JSON.stringify(m));
const slow = marks.filter((m) => m.ms > 800).slice(0, 12);
console.log("--- APIs lentas (>800 ms) ---");
for (const s of slow) console.log(JSON.stringify(s));

await browser.close();
