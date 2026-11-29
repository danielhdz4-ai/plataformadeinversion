// Inspección geométrica de las tarjetas de Oportunidades.
import { chromium } from "playwright";

const BASE = process.argv[2] ?? "https://radarinversion.com";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
await page.goto(`${BASE}/app/oportunidades`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForTimeout(9000);

const info = await page.evaluate(() => {
  const out = {};
  const header = document.querySelector("header, [class*='sticky']");
  const main = document.querySelector("main") ?? document.body;
  const scrollContainers = [...document.querySelectorAll("*")]
    .filter((el) => {
      const s = getComputedStyle(el);
      return /(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 50;
    })
    .slice(0, 5)
    .map((el) => ({
      tag: el.tagName,
      cls: String(el.className).slice(0, 70),
      clientH: el.clientHeight,
      scrollH: el.scrollHeight,
    }));
  const img = document.querySelector("img");
  const walk = [];
  let el = img;
  for (let i = 0; i < 12 && el; i++) {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    walk.push({
      tag: el.tagName,
      cls: String(el.className).slice(0, 55),
      h: Math.round(r.height),
      w: Math.round(r.width),
      top: Math.round(r.top),
      display: cs.display,
      overflow: cs.overflow,
      aspect: cs.aspectRatio,
    });
    el = el.parentElement;
  }
  out.mainRect = main.getBoundingClientRect().toJSON();
  out.bodyScroll = { sh: document.body.scrollHeight, ch: document.body.clientHeight };
  out.scrollContainers = scrollContainers;
  out.imgChain = walk;
  return out;
});
console.log(JSON.stringify(info, null, 2));
await browser.close();
