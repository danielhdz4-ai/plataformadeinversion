import { chromium } from "playwright";
const BASE = "https://radarinversion.com";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto(`${BASE}/app/explorar?cp=41001`, { waitUntil: "networkidle", timeout: 90000 }).catch(() => {});
await page.waitForTimeout(4000);
const btns = await page.evaluate(() =>
  [...document.querySelectorAll("button")]
    .filter((x) => ["Dividido", "Mapa", "Listado", "Ampliar"].includes(x.innerText.trim()))
    .map((x) => ({ t: x.innerText.trim(), title: x.title }))
);
console.log("controles", JSON.stringify(btns));
await page.locator("button", { hasText: "Mapa" }).first().click();
await page.waitForTimeout(2500);
await page.screenshot({ path: "modo-mapa.png" });
console.log(
  "botones en modo mapa:",
  await page.evaluate(
    () =>
      [...document.querySelectorAll("button")].filter((x) =>
        ["Dividido", "Mapa", "Listado", "Ampliar"].includes(x.innerText.trim())
      ).length
  )
);
await page.locator("button", { hasText: "Listado" }).first().click();
await page.waitForTimeout(2000);
await page.screenshot({ path: "modo-listado.png" });
console.log(
  "cards en modo listado",
  await page.evaluate(() => document.querySelectorAll('a[href*="/app/listings/"]').length)
);
await browser.close();
