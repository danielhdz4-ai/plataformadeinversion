// Diagnóstico visual de Oportunidades: por qué las tarjetas no muestran foto.
import { chromium } from "playwright";

const BASE = process.argv[2] ?? "https://radarinversion.com";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.on("console", (m) => {
  if (m.type() === "error") console.log("CONSOLE-ERR:", m.text().slice(0, 200));
});
page.on("response", async (r) => {
  const u = r.url();
  if (u.includes("/api/image-proxy")) {
    console.log("IMG", r.status(), u.slice(u.indexOf("u=") + 2, 120));
  }
});

await page.goto(`${BASE}/app/oportunidades`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForTimeout(9000);

const info = await page.evaluate(() => {
  const imgs = [...document.querySelectorAll("img")];
  const cards = [...document.querySelectorAll("[data-listing-card], article, li")]
    .filter((el) => el.querySelector("img"))
    .slice(0, 3);
  const first = imgs[0];
  const rect = first?.getBoundingClientRect();
  return {
    imgCount: imgs.length,
    firstSrc: first?.src?.slice(0, 120) ?? null,
    firstLoaded: first?.complete,
    firstNatural: first?.naturalWidth,
    firstRect: rect ? { w: Math.round(rect.width), h: Math.round(rect.height), top: Math.round(rect.top) } : null,
    bodyText: document.body.innerText.slice(0, 400).replace(/\s+/g, " "),
    emptyState: document.body.innerText.includes("Aún no hay oportunidades"),
    cardsWithImg: cards.length,
    scrollHeight: document.body.scrollHeight,
  };
});
console.log(JSON.stringify(info, null, 2));

await page.screenshot({ path: "oportunidades-debug.png", fullPage: false });
console.log("screenshot → oportunidades-debug.png");

await browser.close();
