import { chromium } from "playwright";

const id = process.argv[2];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
await page.goto(`https://radarinversion.com/app/listings/${id}`, { waitUntil: "networkidle", timeout: 90000 });
await page.waitForTimeout(1500);
await page.getByText("Catastro", { exact: true }).first().click();
await page.waitForTimeout(2000);
const html = await page.evaluate(() => {
  const h = [...document.querySelectorAll("h3")].find((e) => e.textContent?.trim() === "Catastro");
  if (!h) return "sin sección";
  const sec = h.closest("section") ?? h.parentElement;
  const cs = getComputedStyle(sec);
  return {
    text: sec.innerText.replace(/\s+/g, " ").slice(0, 300),
    opacity: cs.opacity,
    visibility: cs.visibility,
    rect: JSON.stringify(sec.getBoundingClientRect()),
    ws: cs.whiteSpace,
  };
});
console.log(JSON.stringify(html, null, 1));
await page.screenshot({ path: "ficha-catastro.png" });
await browser.close();
