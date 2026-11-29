import { chromium } from "playwright";
const BASE = "https://radarinversion.com";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });

for (const cp of ["41001", "28004"]) {
  await page.goto(`${BASE}/app/explorar?cp=${cp}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(5000);
  const r = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('a[href*="/app/listings/"]')];
    const imgs = [...document.querySelectorAll("img")].filter((i) => {
      const b = i.getBoundingClientRect();
      return b.width > 40 && i.src.includes("image-proxy");
    });
    return {
      cards: cards.length,
      proxyImgs: imgs.length,
      loaded: imgs.filter((i) => i.complete && i.naturalWidth > 0).length,
      sample: imgs.slice(0, 3).map((i) => ({ src: i.src.slice(0, 110), nw: i.naturalWidth })),
      firstCardBox: cards[0]?.getBoundingClientRect()
        ? { w: Math.round(cards[0].getBoundingClientRect().width), h: Math.round(cards[0].getBoundingClientRect().height) }
        : null,
    };
  });
  console.log(cp, JSON.stringify(r, null, 1));
}
await page.screenshot({ path: "explorar-28004.png" });
await browser.close();
