import { chromium } from "playwright";
const BASE = "https://radarinversion.com";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const fails = [];
page.on("response", async (r) => {
  if (r.url().includes("/api/image-proxy") && r.status() >= 400) {
    const u = new URL(r.url()).searchParams.get("u");
    fails.push({ host: u ? new URL(u).hostname : "?", status: r.status(), u: String(u).slice(0, 90) });
  }
});
await page.goto(`${BASE}/app/explorar?cp=41001`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(9000);
const byHost = {};
for (const f of fails) byHost[f.host] = (byHost[f.host] ?? 0) + 1;
console.log("fallos por host", JSON.stringify(byHost));
console.log("ejemplos", JSON.stringify(fails.slice(0, 6), null, 1));
const ok = await page.evaluate(
  () =>
    [...document.querySelectorAll("img")].filter((i) => i.src.includes("image-proxy") && i.complete && i.naturalWidth > 0)
      .length
);
console.log("imágenes OK en DOM", ok);
await browser.close();
