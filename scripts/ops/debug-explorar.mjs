// ¿Por qué Explorar muestra 0 imágenes sin CP?
import { chromium } from "playwright";

const BASE = process.argv[2] ?? "https://radarinversion.com";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const api = [];
page.on("response", (r) => {
  const u = r.url();
  if (u.includes("/api/")) api.push(`${r.status()} ${u.replace(BASE, "").slice(0, 110)}`);
});
page.on("console", (m) => {
  if (m.type() === "error") console.log("CONSOLE:", m.text().slice(0, 160));
});
await page.goto(`${BASE}/app/explorar`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForTimeout(12000);
const info = await page.evaluate(() => ({
  imgs: document.querySelectorAll("img").length,
  text: document.body.innerText.replace(/\s+/g, " ").slice(0, 600),
  hasMap: Boolean(document.querySelector(".leaflet-container, canvas")),
  cards: document.querySelectorAll("article").length,
}));
console.log(JSON.stringify(info, null, 2));
console.log("--- llamadas API ---");
console.log(api.slice(0, 14).join("\n") || "(ninguna)");
await page.screenshot({ path: "explorar-debug.png" });
await browser.close();
