// Explorar con zona activa: ¿cargan inmuebles e imágenes al buscar un CP?
import { chromium } from "playwright";

const BASE = process.argv[2] ?? "https://radarinversion.com";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const api = [];
page.on("response", (r) => {
  const u = r.url();
  if (u.includes("/api/")) api.push(`${r.status()} ${u.replace(BASE, "").slice(0, 100)}`);
});
page.on("console", (m) => {
  if (m.type() === "error") console.log("CONSOLE:", m.text().slice(0, 140));
});

await page.goto(`${BASE}/app/explorar?cp=28013`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForTimeout(15000);

const info = await page.evaluate(() => {
  const imgs = [...document.querySelectorAll("img")];
  return {
    imgs: imgs.length,
    loaded: imgs.filter((i) => i.complete && i.naturalWidth > 0).length,
    broken: imgs.filter((i) => i.complete && i.naturalWidth === 0).length,
    proxied: imgs.filter((i) => (i.currentSrc || i.src).includes("/api/image-proxy")).length,
    cards: document.querySelectorAll("article").length,
    text: document.body.innerText.replace(/\s+/g, " ").slice(0, 420),
  };
});
console.log(JSON.stringify(info, null, 2));
console.log("--- API ---");
console.log(api.slice(0, 12).join("\n"));
await page.screenshot({ path: "explorar-cp.png" });
await browser.close();
