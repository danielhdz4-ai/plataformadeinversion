import { chromium } from "playwright";
const BASE = "https://radarinversion.com";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto(`${BASE}/app/explorar?cp=41001`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(6000);
const r = await page.evaluate(() => {
  const modal = document.querySelector('[role="dialog"], .maplibregl-popup, .fixed.inset-0');
  const scrollY = window.scrollY;
  const main = document.querySelector("main");
  const texts = [...document.querySelectorAll("h1,h2,h3")].slice(0, 8).map((h) => h.textContent?.slice(0, 40));
  return {
    scrollY,
    docH: document.documentElement.scrollHeight,
    innerH: window.innerHeight,
    modal: modal ? modal.className.slice(0, 80) : null,
    mainScroll: main ? { sh: main.scrollHeight, ch: main.clientHeight } : null,
    headings: texts,
    cards: document.querySelectorAll('a[href*="/app/listings/"]').length,
  };
});
console.log(JSON.stringify(r, null, 1));
// Inspecciona el árbol de alto de contenedores
const chain = await page.evaluate(() => {
  let el = document.querySelector("main") ?? document.body;
  const out = [];
  for (let i = 0; i < 7 && el; i++) {
    const cs = getComputedStyle(el);
    out.push({
      tag: el.tagName + "." + String(el.className).slice(0, 50),
      h: el.getBoundingClientRect().height,
      overflow: cs.overflow,
      display: cs.display,
      flex: cs.flex,
    });
    el = el.firstElementChild;
  }
  return out;
});
console.log(JSON.stringify(chain, null, 1));
await page.screenshot({ path: "explorar-debug.png" });
await browser.close();
