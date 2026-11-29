import { chromium } from "playwright";

const cp = process.argv[2] ?? "08026";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 950 } });
const hits = [];
page.on("response", async (r) => {
  const u = r.url();
  if (/penotariado|arcgis|rest\/services|estadistic|informe|api/i.test(u) && !/\.(png|jpg|css|woff2?|svg)/i.test(u)) {
    let body = "";
    try {
      const ct = r.headers()["content-type"] ?? "";
      if (/json/.test(ct)) body = (await r.text()).slice(0, 220);
    } catch {}
    hits.push(`${r.status()} ${r.request().method()} ${u.slice(0, 170)} :: ${body}`);
  }
});
await page.goto("https://www.penotariado.com/inmobiliario/es/home", { waitUntil: "domcontentloaded", timeout: 90000 });
await page.waitForTimeout(6000);
for (const s of ["Aceptar", "Acepto", "Aceptar cookies", "Cerrar"]) {
  const b = page.locator(`text=${s}`).first();
  if (await b.count().catch(() => 0)) await b.click({ timeout: 2000 }).catch(() => {});
}
await page.waitForTimeout(2000);

// Buscar caja de búsqueda por CP
const inputs = await page.evaluate(() =>
  [...document.querySelectorAll("input")].map((i) => `${i.type}:${i.placeholder}:${i.id}:${i.className.toString().slice(0, 40)}`)
);
console.log("INPUTS:", inputs.join(" | "));
console.log("TEXTO:", (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ").slice(0, 1200));
await page.screenshot({ path: "notariado-home.png" });
console.log("\nPETICIONES:");
for (const h of hits.slice(0, 25)) console.log(" ", h);
await browser.close();
