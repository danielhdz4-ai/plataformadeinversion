import { createClient } from "@supabase/supabase-js";
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../..");
for (const f of [".env.local", "apps/web/.env.local"]) {
  try {
    for (const line of readFileSync(join(repoRoot, f), "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  } catch {}
}
const BASE = "https://radarinversion.com";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const svc = process.env.SUPABASE_SERVICE_ROLE_KEY;
const admin = createClient(url, svc, { auth: { persistSession: false } });
const email = `free-txt-${Date.now()}@radarinversion.com`;
const password = `Free!${Date.now().toString(36)}9Aa`;
const { data: created } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
const anon = createClient(url, anonKey, { auth: { persistSession: false } });
const { data: si } = await anon.auth.signInWithPassword({ email, password });
const ref = new URL(url).hostname.split(".")[0];
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await context.addCookies([
  {
    name: `sb-${ref}-auth-token`,
    value: `base64-${Buffer.from(JSON.stringify(si.session), "utf8").toString("base64url")}`,
    domain: "radarinversion.com",
    path: "/",
    httpOnly: false,
    secure: true,
    sameSite: "Lax",
  },
]);
const page = await context.newPage();
await page.goto(`${BASE}/app/inicio`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForLoadState("networkidle").catch(() => {});
await page.waitForTimeout(3000);
const text = await page.locator("body").innerText();
const lines = text.split(/\n+/).map((s) => s.trim()).filter(Boolean);
const idx = lines.findIndex((l) => /oportunidades activas/i.test(l));
console.log("idx", idx, "KPI block:", JSON.stringify(lines.slice(Math.max(0, idx - 2), idx + 14), null, 1));
console.log("lines con 48/351/Gratis/Vista:", lines.filter((l) => /48|351|Gratis|Vista previa|Starter/i.test(l)).slice(0, 20));
const pay = await page.locator("text=Vista previa del escaparate").count();
console.log("PaywallCard count:", pay);
// fetch requests made by inicio
await context.close();
await browser.close();
await admin.auth.admin.deleteUser(created.user.id).catch(() => {});
