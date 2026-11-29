import { chromium } from "playwright";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const apis = new Set();
page.on("response", (r) => {
  const u = r.url();
  const ct = (r.headers()["content-type"] ?? "").toLowerCase();
  if (ct.includes("json") || /api|service|arcgis|stats/i.test(u)) {
    if (!/\.(js|css|png|jpg|webp|woff2?|svg)/.test(u)) apis.add(`${r.status()} ${u.slice(0, 170)}`);
  }
});
await page.goto("https://www.penotariado.com/inmobiliario/es/home", { waitUntil: "networkidle", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(4000);
const links = await page.evaluate(() =>
  [...document.querySelectorAll("a")].map((a) => ({ t: a.innerText.trim().slice(0, 40), h: a.getAttribute("href") })).filter((x) => x.h && !x.h.startsWith("#"))
);
console.log("links", JSON.stringify(links.slice(0, 25)));
await browser.close();
console.log("apis", [...apis].slice(0, 20).join("\n"));
