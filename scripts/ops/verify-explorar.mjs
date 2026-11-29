/**
 * Verificación visual + funcional de Explorar: modos de layout, pins, lista y ficha.
 */
import { chromium } from "playwright";

const BASE = process.argv[2] ?? "https://radarinversion.com";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const t0 = Date.now();

await page.goto(`${BASE}/app/explorar?cp=41001`, { waitUntil: "domcontentloaded", timeout: 60000 });
let firstCard = null;
for (let i = 0; i < 80; i++) {
  const n = await page.evaluate(() => document.querySelectorAll('a[href*="/app/listings/"]').length);
  if (n > 0) { firstCard = Date.now() - t0; break; }
  await page.waitForTimeout(250);
}
const info = await page.evaluate(() => {
  const txt = document.body.innerText.replace(/\s+/g, " ");
  const cards = document.querySelectorAll('a[href*="/app/listings/"]').length;
  const imgs = [...document.querySelectorAll('img')].filter((i) => i.getBoundingClientRect().width > 40);
  const broken = imgs.filter((i) => !i.complete || i.naturalWidth === 0).length;
  return { cards, imgs: imgs.length, broken, zone: txt.match(/CP 41001[^.]{0,60}/)?.[0] ?? null };
});
console.log("primera tarjeta", firstCard, "ms", JSON.stringify(info));
await page.screenshot({ path: "explorar-split.png" });

// Cambiar a modo mapa
await page.getByRole("button", { name: "Mapa", exact: true }).click();
await page.waitForTimeout(1500);
await page.screenshot({ path: "explorar-mapa.png" });
const mapBox = await page.evaluate(() => {
  const el = document.querySelector(".maplibregl-map, .leaflet-container");
  const r = el?.getBoundingClientRect();
  return r ? { w: Math.round(r.width), h: Math.round(r.height) } : null;
});
console.log("mapa en modo Mapa", JSON.stringify(mapBox));

// Modo listado
await page.getByRole("button", { name: "Listado", exact: true }).click();
await page.waitForTimeout(1200);
await page.screenshot({ path: "explorar-listado.png" });

// Abrir ficha (overlay) y comprobar que no desplaza el layout
await page.getByRole("button", { name: "Dividido", exact: true }).click();
await page.waitForTimeout(800);
const firstLink = page.locator('a[href*="/app/listings/"]').first();
const cardText = await firstLink.evaluate((a) => a.closest("button,a")?.innerText ?? a.innerText);
await firstLink.click({ force: true }).catch(() => {});
await page.waitForTimeout(2500);
const panel = await page.evaluate(() => {
  const aside = document.querySelector("aside");
  const r = aside?.getBoundingClientRect();
  return r ? { x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height) } : null;
});
console.log("panel detalle", JSON.stringify(panel), "| card:", cardText.slice(0, 60).replace(/\n/g, " "));
await page.screenshot({ path: "explorar-detalle.png" });

await browser.close();
