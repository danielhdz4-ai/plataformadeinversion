import { chromium } from "playwright";
const BASE = "https://radarinversion.com";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });

// 1) Escáner con resultados
await page.goto(`${BASE}/app/scan/3c92e9f4-521d-4b7e-8865-6102e9e98b78`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(5000);
await page.screenshot({ path: "scan-fix.png" });

// 2) Ficha de inmueble (sin fondo lima)
await page.goto(`${BASE}/app/oportunidades`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(4000);
const first = page.locator('a[href*="/app/listings/"]').first();
const href = await first.getAttribute("href").catch(() => null);
console.log("listing", href);
if (href) {
  await page.goto(`${BASE}${href}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(4000);
  const r = await page.evaluate(() => {
    const lime = [...document.querySelectorAll("*")].filter((el) =>
      getComputedStyle(el).backgroundColor === "rgb(198, 241, 53)"
    ).map((el) => el.className.toString().slice(0, 60));
    return { limeBoxes: lime.slice(0, 5), h1: document.querySelector("h1")?.textContent?.slice(0, 60) };
  });
  console.log(JSON.stringify(r));
  await page.screenshot({ path: "listing-fix.png" });
}
await browser.close();
