/**
 * Auditoría: imágenes que fallan por proxy (por host y por portal) + contraste en claro/oscuro.
 */
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
for (const line of readFileSync("apps/web/.env.local", "utf8").split(/\r?\n/)) {
  if (!line.includes("=") || line.trim().startsWith("#")) continue;
  const i = line.indexOf("=");
  if (!process.env[line.slice(0, i).trim()]) process.env[line.slice(0, i).trim()] = line.slice(i + 1).trim();
}
const { createClient } = require("../../apps/web/node_modules/@supabase/supabase-js");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

// 1) Muestra de portadas por portal
const { data } = await db
  .from("listings")
  .select("thumbnail_url,source_portal")
  .eq("status", "active")
  .eq("operation", "sale")
  .not("thumbnail_url", "is", null)
  .limit(3000);
const byPortal = new Map();
for (const r of data ?? []) {
  if (!r.thumbnail_url) continue;
  const arr = byPortal.get(r.source_portal) ?? [];
  if (arr.length < 12) arr.push(r.thumbnail_url);
  byPortal.set(r.source_portal, arr);
}

const stats = {};
for (const [portal, urls] of byPortal) {
  let ok = 0, bad = 0;
  const errs = [];
  for (const u of urls) {
    try {
      const res = await fetch(
        "https://radarinversion.com/api/image-proxy?u=" + encodeURIComponent(u),
        { signal: AbortSignal.timeout(15000) }
      );
      if (res.ok) ok++;
      else {
        bad++;
        errs.push(`${res.status} ${new URL(u).hostname}`);
      }
    } catch (e) {
      bad++;
      errs.push(`ERR ${new URL(u).hostname}`);
    }
  }
  stats[portal] = { ok, bad, errs: [...new Set(errs)].slice(0, 3) };
}
console.log("== proxy por portal ==");
console.log(JSON.stringify(stats, null, 1));

// 2) Contraste en claro y oscuro sobre pantallas clave
const BASE = "https://radarinversion.com";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const contrastIssues = async () =>
  page.evaluate(() => {
    const lum = (c) => {
      const [r, g, b] = c.map((v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const parse = (s) => (s.match(/\d+(\.\d+)?/g) ?? []).slice(0, 3).map(Number);
    const bgOf = (el) => {
      let n = el;
      while (n && n !== document.documentElement) {
        const bg = getComputedStyle(n).backgroundColor;
        const a = bg.match(/rgba?\(([^)]+)\)/);
        if (a) {
          const p = a[1].split(",").map((x) => parseFloat(x));
          if (p.length < 4 || p[3] > 0.6) return p.slice(0, 3);
        }
        n = n.parentElement;
      }
      return parse(getComputedStyle(document.body).backgroundColor) || [255, 255, 255];
    };
    const out = [];
    const els = [...document.querySelectorAll("p,span,a,h1,h2,h3,button,td,label,div")].slice(0, 3000);
    for (const el of els) {
      const txt = (el.textContent ?? "").trim();
      if (!txt || txt.length > 80 || el.children.length > 0) continue;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity < 0.4) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      const fg = parse(cs.color);
      if (fg.length < 3) continue;
      const bg = bgOf(el);
      const l1 = lum(fg), l2 = lum(bg);
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      if (ratio < 3) {
        out.push({ cls: String(el.className).slice(0, 70), txt: txt.slice(0, 40), ratio: +ratio.toFixed(2), fg, bg });
      }
    }
    return out;
  });

for (const theme of ["dark", "light"]) {
  await page.goto(`${BASE}/app/explorar?cp=08001`, { waitUntil: "domcontentloaded" });
  if (theme === "light") {
    await page.evaluate(() => {
      document.documentElement.classList.remove("dark");
      document.documentElement.classList.add("light");
      localStorage.setItem("theme", "light");
      localStorage.setItem("pi-theme", "light");
    });
  }
  await page.waitForTimeout(6000);
  const issues = await contrastIssues();
  console.log(`== contraste ${theme}: ${issues.length} problemas ==`);
  console.log(JSON.stringify(issues.slice(0, 10), null, 1));
  await page.screenshot({ path: `audit-${theme}.png` });
}
await browser.close();
