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
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const email = `free-kpi-${Date.now()}@radarinversion.com`;
const password = `Free!${Date.now().toString(36)}9Aa`;
const { data: created } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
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
page.on("response", async (r) => {
  if (r.url().includes("/api/opportunities")) {
    const j = await r.json().catch(() => null);
    console.log(
      "RESP",
      r.status(),
      r.url().replace("https://radarinversion.com", ""),
      "items=", j?.items?.length,
      "totalQualified=", j?.totalQualified,
      "listableVisible=", j?.listableVisible,
      "showcaseVisible=", j?.showcaseVisible,
      "plan=", j?.plan
    );
  }
});
await page.goto("https://radarinversion.com/app/inicio", { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForLoadState("networkidle").catch(() => {});
for (let i = 0; i < 8; i++) {
  await page.waitForTimeout(1000);
  const txt = await page.locator("body").innerText();
  const m = txt.match(/OPORTUNIDADES ACTIVAS\s*\n?\s*([^\n]+)/);
  console.log(`t=${i + 1}s KPI:`, JSON.stringify(m?.[1] ?? "?"), "| contiene 351:", /351/.test(txt), "| ctx:", JSON.stringify(txt.slice(Math.max(0, (m?.index ?? 0) - 20), (m?.index ?? 0) + 60)));
  if (m && /\d/.test(m[1]) && !/^0$/.test(m[1].trim())) break;
}
await context.close();
await browser.close();
await admin.auth.admin.deleteUser(created.user.id).catch(() => {});
