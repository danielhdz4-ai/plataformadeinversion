import { chromium } from "playwright";
const BASE = "https://radarinversion.com";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });

const created = await fetch(`${BASE}/api/scans`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    polygon: {
      type: "Polygon",
      coordinates: [[[-3.71, 40.42], [-3.70, 40.42], [-3.70, 40.41], [-3.71, 40.41], [-3.71, 40.42]]],
    },
    operation: "buy_to_rent",
    filters: { priceMin: 0, priceMax: 2_000_000 },
  }),
}).then((r) => r.json());
await fetch(`${BASE}/api/scans/${created.scanId}/run`, { method: "POST" });
const id = created.scanId;
await page.goto(`${BASE}/app/scan/${id}`, { waitUntil: "domcontentloaded" });

// Captura del overlay de progreso
await page.waitForTimeout(2500);
await page.screenshot({ path: "scan-progreso.png" });

for (let i = 0; i < 20; i++) {
  await page.waitForTimeout(2000);
  const n = await page.evaluate(() => document.querySelectorAll('a[href*="/app/listings/"]').length);
  if (n > 0) break;
}
await page.waitForTimeout(1500);
const info = await page.evaluate(() => {
  const txt = document.body.innerText.replace(/\s+/g, " ");
  return {
    subtitle: txt.match(/\d+ visibles[^.]{0,60}/)?.[0] ?? null,
    cards: document.querySelectorAll('a[href*="/app/listings/"]').length,
    imgs: [...document.querySelectorAll("img")].filter((i) => i.getBoundingClientRect().width > 40).length,
    loaded: [...document.querySelectorAll("img")].filter(
      (i) => i.getBoundingClientRect().width > 40 && i.complete && i.naturalWidth > 0
    ).length,
  };
});
console.log(id, JSON.stringify(info));
await page.screenshot({ path: "scan-final.png" });

// Aplicar un filtro de precio bajo desde la UI y comprobar que la lista responde
const before = info.cards;
await page.locator('input[type="range"]').first().evaluate((el) => {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
  setter.call(el, "150000");
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
});
await page.waitForTimeout(1200);
const after = await page.evaluate(() => document.querySelectorAll('a[href*="/app/listings/"]').length);
console.log("filtro precio <=150k:", before, "->", after);
await page.screenshot({ path: "scan-filtro.png" });
await browser.close();
