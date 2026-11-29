// ¿Por qué la foto de la ficha (ListingDetailFullView) no se ve?
import { chromium } from "playwright";

const BASE = process.argv[2] ?? "https://radarinversion.com";
const ID = process.argv[3];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const imgs = [];
page.on("response", (r) => {
  if (r.url().includes("image-proxy")) imgs.push(`${r.status()} ${r.headers()["content-type"]}`);
});
page.on("console", (m) => {
  if (m.type() === "error") console.log("ERR:", m.text().slice(0, 140));
});

await page.goto(`${BASE}/app/listings/${ID}?from=explorar`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForTimeout(7000);

const info = await page.evaluate(() => {
  const im = document.querySelector("img");
  const chain = [];
  let el = im;
  for (let i = 0; i < 6 && el; i++) {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    chain.push({
      tag: el.tagName,
      cls: String(el.className).slice(0, 50),
      w: Math.round(r.width),
      h: Math.round(r.height),
      op: cs.opacity,
      pos: cs.position,
      z: cs.zIndex,
    });
    el = el.parentElement;
  }
  return {
    src: im?.src ?? null,
    loaded: im?.complete,
    natural: im?.naturalWidth,
    chain,
  };
});
console.log(JSON.stringify(info, null, 1));
console.log("proxy:", imgs.slice(0, 3).join(" | "));
await page.screenshot({ path: "ficha-debug.png" });
await browser.close();
