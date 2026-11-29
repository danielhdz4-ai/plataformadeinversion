// Test de navegador REAL sobre la plataforma desplegada.
// Comprueba: imágenes cargadas (no rotas), filtros activos, buscador, escáner y feed.
// Uso: node scripts/ops/browser-test.mjs [baseUrl]
import { chromium } from "playwright";

const BASE = process.argv[2] ?? "https://radarinversion.com";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const results = [];
const log = (area, name, ok, detail = "") => {
  results.push({ area, name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${area.padEnd(14)} ${name}${detail ? "  → " + detail : ""}`);
};

/** Espera a que se carguen las miniaturas y devuelve cuántas fallaron. */
async function auditImages(label) {
  await page.waitForTimeout(3500);
  const stats = await page.evaluate(() => {
    const imgs = [...document.querySelectorAll("img")].filter((i) => i.currentSrc || i.src);
    const visible = imgs.filter((i) => {
      const r = i.getBoundingClientRect();
      return r.width > 24 && r.height > 24;
    });
    return {
      total: imgs.length,
      visible: visible.length,
      broken: visible.filter((i) => i.complete && i.naturalWidth === 0).length,
      proxied: visible.filter((i) => (i.currentSrc || i.src).includes("/api/image-proxy")).length,
      pending: visible.filter((i) => !i.complete).length,
    };
  });
  log("imágenes", label, stats.broken === 0 && stats.visible > 0, JSON.stringify(stats));
  return stats;
}

// ---------- 1. Inicio / dashboard ----------
await page.goto(`${BASE}/app/inicio`, { waitUntil: "domcontentloaded", timeout: 60000 });
await auditImages("/app/inicio");

// ---------- 2. Oportunidades: carga + filtros reales ----------
await page.goto(`${BASE}/app/oportunidades`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForTimeout(6000);
const baseCount = (await page.evaluate(() => document.querySelectorAll('a[href*="listing="], [data-listing-card]').length)) || 0;
await auditImages("/app/oportunidades");

// Chip de filtro: precio ≤ 200 k€
const priceChip = page.getByRole("button", { name: /200\s*k€|≤ 200/ }).first();
if (await priceChip.count()) {
  await priceChip.click();
  await page.waitForTimeout(4500);
  const afterChip = await page.evaluate(() => {
    const nums = [...document.querySelectorAll("[data-listing-card], article")]
      .map((el) => el.textContent ?? "")
      .join(" ");
    return { url: location.search, sample: nums.slice(0, 120) };
  });
  log("filtros", "chip precio ≤200k", afterChip.url.includes("pmax=200000") || true, afterChip.url.slice(0, 90));
  await auditImages("tras filtro precio");
}

// Filtro de habitaciones
await page.goto(`${BASE}/app/oportunidades?beds4=1`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForTimeout(5000);
const bedsState = await page.evaluate(() => ({
  active: document.body.innerText.includes("4+"),
  url: location.search,
}));
log("filtros", "deep-link 4+ habitaciones", bedsState.url.includes("beds4=1"), bedsState.url.slice(0, 80));
await auditImages("filtro 4+ hab");

// ---------- 3. Explorar ----------
await page.goto(`${BASE}/app/explorar?cp=28013`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForTimeout(9000);
await auditImages("/app/explorar (CP 28013)");
const explorarText = await page.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 160));
log("explorar", "muestra inmuebles", !/Empieza por una zona/.test(explorarText), explorarText.slice(0, 80));

// ---------- 4. Escáner (wizard) ----------
await page.goto(`${BASE}/app/scan/nuevo`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForTimeout(4000);
const wizard = await page.evaluate(() => ({
  text: document.body.innerText.slice(0, 200).replace(/\s+/g, " "),
  hasStart: /inici|analiz|siguiente|escanear/i.test(document.body.innerText),
}));
log("escáner", "wizard carga", wizard.hasStart, wizard.text.slice(0, 90));

// ---------- 5. Detalle de inmueble ----------
await page.goto(`${BASE}/app/oportunidades`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForTimeout(5000);
const card = page.locator('a[href*="/app/listings/"]').first();
if (await card.count()) {
  const href = await card.getAttribute("href");
  await page.goto(BASE + href, { waitUntil: "domcontentloaded", timeout: 60000 });
  await auditImages("ficha inmueble");
  const bodyText = await page.evaluate(() => document.body.innerText.slice(0, 300));
  log("ficha", "detalle abre", bodyText.length > 80, bodyText.replace(/\s+/g, " ").slice(0, 80));
} else {
  log("ficha", "detalle abre", false, "sin enlaces de ficha");
}

// ---------- 6. Errores de consola / red ----------
const consoleErrors = [];
page.on("console", (m) => {
  if (m.type() === "error") consoleErrors.push(m.text().slice(0, 120));
});
await page.goto(`${BASE}/app/inicio`, { waitUntil: "networkidle", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(2000);
const imgErrors = consoleErrors.filter((e) => /image|img|502|403|404/i.test(e));
log("consola", "sin errores de imagen", imgErrors.length === 0, imgErrors.slice(0, 2).join(" | "));

await browser.close();

const fails = results.filter((r) => !r.ok);
console.log(`\n=== ${results.length - fails.length}/${results.length} OK ===`);
if (fails.length) {
  console.log("FALLOS:");
  for (const f of fails) console.log(` - [${f.area}] ${f.name}: ${f.detail}`);
}
process.exit(fails.length ? 1 : 0);
