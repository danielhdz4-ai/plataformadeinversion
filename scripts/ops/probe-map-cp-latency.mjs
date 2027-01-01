/**
 * p95 de latencia GET /api/map/listings-by-cp?live=0 (Plus).
 * node --env-file=apps/web/.env.local scripts/ops/probe-map-cp-latency.mjs 28012 28005 08001 46001
 */
import { chromium } from "playwright";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
function loadEnv(rel) {
  const out = {};
  try {
    for (const line of readFileSync(join(root, rel), "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m) out[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  } catch {
    /* */
  }
  return out;
}
const env = { ...loadEnv(".env.local"), ...loadEnv("apps/web/.env.local"), ...process.env };
const BASE = (env.QA_BASE_URL ?? "https://radarinversion.com").replace(/\/$/, "");
const cps = process.argv.slice(2).length ? process.argv.slice(2) : ["28012", "28005", "08001", "46001"];

const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const email = `maplat-${Date.now()}@radarinversion.com`;
const password = `Qa!${Date.now().toString(36)}9Aa`;
const { data: created } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
await admin.from("subscriptions").upsert(
  { user_id: created.user.id, plan: "plus", status: "active", provider: "map-latency" },
  { onConflict: "user_id" }
);

const browser = await chromium.launch();
const page = await browser.newContext().then((c) => c.newPage());
await page.goto(`${BASE}/iniciar-sesion?next=/app/explorar`, { timeout: 90_000 });
await page.locator('input[type="email"]').first().fill(email);
await page.locator('input[type="password"]').first().fill(password);
await page.locator('button[type="submit"]').first().click();
await page.waitForURL(/\/app\//, { timeout: 90_000 });

const report = [];
for (const cp of cps) {
  const samples = [];
  for (let i = 0; i < 3; i++) {
    const t0 = performance.now();
    const r = await page.request.get(`${BASE}/api/map/listings-by-cp?cp=${cp}&max=800&live=0&wait=0`);
    const ms = Math.round(performance.now() - t0);
    const body = await r.json().catch(() => ({}));
    samples.push({ ms, status: r.status(), total: body.total ?? null });
  }
  samples.sort((a, b) => a.ms - b.ms);
  report.push({ cp, p50: samples[1].ms, max: samples[2].ms, samples });
}

console.log(JSON.stringify({ base: BASE, report }, null, 2));
const fail = report.some((r) => r.max >= 3000);
await browser.close();
await admin.auth.admin.deleteUser(created.user.id).catch(() => {});
process.exit(fail ? 1 : 0);