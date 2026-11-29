/**
 * Escáner end-to-end en navegador real: crea un scan, lo ejecuta, mide tiempos y
 * detecta por qué el panel queda en «0 mostrados · 0 en ranking · 0 en zona».
 */
import { chromium } from "playwright";

const BASE = process.argv[2] ?? "https://radarinversion.com";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const api = [];
page.on("response", (r) => {
  const u = r.url();
  if (u.includes("/api/scans")) api.push(`${r.status()} ${u.replace(BASE, "").slice(0, 90)}`);
});
page.on("console", (m) => {
  if (m.type() === "error") console.log("CONSOLE-ERR:", m.text().slice(0, 160));
});

// Crear scan por API (misma forma que envía el wizard).
const poly = {
  type: "Polygon",
  coordinates: [[[-3.71, 40.42], [-3.70, 40.42], [-3.70, 40.41], [-3.71, 40.41], [-3.71, 40.42]]],
};
const created = await fetch(`${BASE}/api/scans`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    polygon: poly,
    operation: "buy_to_rent",
    filters: { priceMin: 0, priceMax: 2_000_000, sourcePortals: ["solvia", "hipoges", "fotocasa", "pisos_com"] },
  }),
}).then((r) => r.json());
console.log("scan creado", created.scanId);
await fetch(`${BASE}/api/scans/${created.scanId}/run`, { method: "POST" });

const t0 = Date.now();
await page.goto(`${BASE}/app/scan/${created.scanId}`, { waitUntil: "domcontentloaded", timeout: 60000 });

let state = null;
for (let i = 0; i < 24; i++) {
  await page.waitForTimeout(2500);
  state = await page.evaluate(() => {
    const txt = document.body.innerText.replace(/\s+/g, " ");
    const m = txt.match(/(\d+) mostrados[^0-9]+(\d+) en (?:ranking|scan)[^0-9]+(\d+) en zona/);
    return {
      counts: m ? m.slice(1).map(Number) : null,
      cards: document.querySelectorAll('a[href*="/app/listings/"]').length,
      banner: /No se pudo|Error|falló/i.test(txt),
      progress: txt.includes("Escaneando tu zona"),
    };
  });
  console.log(`t+${Math.round((Date.now() - t0) / 1000)}s`, JSON.stringify(state));
  if (state.cards > 0 || (state.counts && state.counts[1] > 0)) break;
}

// Esperar a que complete y volver a medir.
await page.waitForTimeout(15000);
state = await page.evaluate(() => {
  const txt = document.body.innerText.replace(/\s+/g, " ");
  const m = txt.match(/(\d+) mostrados[^0-9]+(\d+) en (?:ranking|scan)[^0-9]+(\d+) en zona/);
  return {
    counts: m ? m.slice(1).map(Number) : null,
    cards: document.querySelectorAll('a[href*="/app/listings/"]').length,
  };
});
console.log("final", JSON.stringify(state));
console.log("--- llamadas /api/scans ---");
console.log(api.slice(0, 10).join("\n"));
await page.screenshot({ path: "scan-debug.png" });
await browser.close();
