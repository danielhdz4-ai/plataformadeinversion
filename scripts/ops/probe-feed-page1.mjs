/**
 * JSON prod página 1 opportunities (requiere QA cookie o login manual).
 * node --env-file=apps/web/.env.local scripts/ops/probe-feed-page1.mjs
 */
import { chromium } from "playwright";
import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

loadJobEnv();
const BASE = (process.env.QA_BASE_URL ?? "https://radarinversion.com").replace(/\/$/, "");
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const email = `probe-${Date.now()}@radarinversion.com`;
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
await page.waitForTimeout(3000);

const res = await page.request.get(`${BASE}/api/opportunities?limit=100`);
const body = await res.json();
const sample = (body.items ?? []).slice(0, 2).map((i) => ({
  id: i.id,
  city: i.city,
  roi: i.roi,
  score: i.score,
  rentEst: i.rentEst,
}));
console.log(
  JSON.stringify(
    {
      status: res.status(),
      n: body.items?.length,
      nextCursor: body.nextCursor ? "yes" : "no",
      hasMore: body.hasMore,
      catalogListableTotal: body.catalogListableTotal,
      sample,
    },
    null,
    2
  )
);

const text = await page.locator("main").innerText().catch(() => "");
const lines = text.split("\n").filter((l) => /oportunidad|%|ROI/i.test(l)).slice(0, 8);
console.log("SCREEN_LINES", JSON.stringify(lines));

await browser.close();
await admin.auth.admin.deleteUser(created.user.id).catch(() => {});