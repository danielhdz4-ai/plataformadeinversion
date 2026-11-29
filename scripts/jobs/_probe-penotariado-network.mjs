import { chromium } from "playwright";
const browser = await chromium.launch();
const page = await browser.newPage();
const apis = new Set();
page.on("response", (r) => {
  const u = r.url();
  if (/api|service|json|arcgis|stats|precio/i.test(u) && !/\.(js|css|png|jpg|webp|woff2?)/.test(u)) apis.add(`${r.status()} ${u.slice(0, 160)}`);
});
await page.goto("https://www.penotariado.com/inmobiliario/es/home", { waitUntil: "networkidle", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(5000);
// Intentar interactuar con el buscador del mapa
const html = await page.content();
const hasMap = /mapa|map|precio/i.test(html);
console.log("hasMapText", hasMap);
console.log([...apis].slice(0, 25).join("\n"));
await page.screenshot({ path: "penotariado.png" });
await browser.close();
