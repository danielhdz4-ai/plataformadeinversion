/**
 * Mide health, feed y mapa en producción con sesión Plus sintética (Playwright).
 * node --env-file=apps/web/.env.local scripts/ops/measure-prod-latency.mjs
 */
import { chromium } from "playwright";
import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

loadJobEnv();
const BASE = (process.env.QA_BASE_URL ?? "https://radarinversion.com").replace(/\/$/, "");
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

async function timed(label, fn) {
  const t0 = Date.now();
  let res;
  let text = "";
  let extra = {};
  try {
    res = await fn();
    text = await res.text();
    try {
      const j = JSON.parse(text);
      extra = {
        ok: j.ok,
        db: j.db,
        spatialRpcReady: j.spatialRpcReady,
        listingsCount: j.listingsCount,
        n: Array.isArray(j.items) ? j.items.length : Array.isArray(j.features) ? j.features.length : undefined,
        scores: Array.isArray(j.items) ? [...new Set(j.items.slice(0, 20).map((i) => i.score))].slice(0, 6) : undefined,
        verified: Array.isArray(j.items) ? j.items.slice(0, 20).filter((i) => i.discountVerified).length : undefined,
        withPhoto: Array.isArray(j.items) ? j.items.slice(0, 20).filter((i) => i.thumbnailUrl).length : undefined,
        source: j.source,
        code: j.code,
        degraded: j.degraded,
      };
    } catch {
      extra = { body: text.slice(0, 80) };
    }
  } catch (e) {
    extra = { error: e instanceof Error ? e.message : String(e) };
  }
  const ms = Date.now() - t0;
  console.log(
    JSON.stringify({
      label,
      ms,
      status: res?.status() ?? 0,
      bytes: text.length,
      cache: res?.headers()["x-vercel-cache"] ?? null,
      cacheControl: res?.headers()["cache-control"] ?? null,
      ...extra,
    })
  );
  return ms;
}

const email = `perf-${Date.now()}@radarinversion.com`;
const password = `Qa!${Date.now().toString(36)}9Aa`;
const { data: created } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
await admin.from("subscriptions").upsert(
  { user_id: created.user.id, plan: "plus", status: "active", provider: "probe" },
  { onConflict: "user_id" }
);

const browser = await chromium.launch();
const ctx = await browser.newContext();
const page = await ctx.newPage();
await page.goto(`${BASE}/iniciar-sesion?next=/app/oportunidades`, { waitUntil: "domcontentloaded", timeout: 90_000 });
await page.locator('input[type="email"]').first().fill(email);
await page.locator('input[type="password"]').first().fill(password);
await page.locator('button[type="submit"]').first().click();
await page.waitForURL(/\/app\//, { timeout: 90_000 });
await page.waitForTimeout(4000);

const madrid = "minLng=-3.85&minLat=40.35&maxLng=-3.55&maxLat=40.55&zoom=12";
console.log(JSON.stringify({ base: BASE, at: new Date().toISOString() }));
await timed("health", () => page.request.get(`${BASE}/api/health`));
await timed("health-lite", () => page.request.get(`${BASE}/api/health?lite=1`));
await timed("feed-20", () => page.request.get(`${BASE}/api/opportunities?limit=20`));
await timed("feed-20-r2", () => page.request.get(`${BASE}/api/opportunities?limit=20`));
await timed("feed-100", () => page.request.get(`${BASE}/api/opportunities?limit=100`));
await timed("feed-100-r2", () => page.request.get(`${BASE}/api/opportunities?limit=100`));
await timed("map-madrid", () => page.request.get(`${BASE}/api/map/listings?${madrid}`));
await timed("map-madrid-r2", () => page.request.get(`${BASE}/api/map/listings?${madrid}`));

await browser.close();
await admin.auth.admin.deleteUser(created.user.id).catch(() => {});
