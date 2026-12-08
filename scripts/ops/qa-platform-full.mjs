/**
 * QA plataforma en prod (sesión real vía password + cookies Playwright).
 * node --env-file=apps/web/.env.local scripts/ops/qa-platform-full.mjs
 */
import { chromium } from "playwright";
import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

loadJobEnv();

const BASE = (process.argv[2] ?? "https://radarinversion.com").replace(/\/$/, "");
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const email = `cursor-qa-full-${Date.now()}@radarinversion.com`;
const password = `Qa!${Date.now().toString(36)}9Aa`;
const report = { base: BASE, checks: [], ok: true };

function record(name, pass, detail) {
  report.checks.push({ name, pass, detail });
  if (!pass) report.ok = false;
}

let uid = null;
try {
  const { data: created, error: ce } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (ce) throw ce;
  uid = created.user.id;
  await admin.from("subscriptions").upsert(
    {
      user_id: uid,
      plan: "plus",
      status: "active",
      provider: "qa_full",
      cancel_at_period_end: false,
    },
    { onConflict: "user_id" }
  );

  const browser = await chromium.launch();
  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  await page.goto(`${BASE}/iniciar-sesion?next=/app/inicio`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await page.locator('input[type="email"]').first().fill(email);
  await page.locator('input[type="password"]').first().fill(password);
  await page.locator('button[type="submit"]').first().click();
  await page.waitForURL(/\/app\//, { timeout: 90_000 });

  await page.waitForTimeout(2000);

  const ent = await (await page.request.get(`${BASE}/api/me/entitlements`)).json();
  record("entitlements", ent.planId === "plus", `plan=${ent.planId}`);

  const opp1 = await page.request.get(`${BASE}/api/opportunities?limit=100`);
  const b1 = await opp1.json();
  const items1 = b1.items ?? [];
  record("opportunities_limit_100", opp1.ok() && items1.length > 0, `status=${opp1.status()} n=${items1.length} source=${b1.source}`);
  record("opportunities_no_limit_error", !String(b1.error ?? "").includes("limit must"), b1.error ?? "ok");

  const roi78 = items1.filter((i) => i.roi != null && Math.abs(i.roi - 7.8) < 0.2).length;
  const nullRoi = items1.filter((i) => i.roi == null).length;
  record("feed_roi78_under_5pct", items1.length === 0 || roi78 / items1.length < 0.05, `roi78=${roi78}/${items1.length}`);
  record("feed_ids_unique", new Set(items1.map((i) => i.id)).size === items1.length, "dedupe ids");

  const cur = b1.nextCursor;
  record("feed_has_cursor", Boolean(cur), `nextCursor=${cur ? "yes" : "no"} catalog=${b1.catalogListableTotal}`);
  if (cur) {
    const opp2 = await page.request.get(`${BASE}/api/opportunities?limit=100&cursor=${encodeURIComponent(cur)}`);
    const b2 = await opp2.json();
    const items2 = b2.items ?? [];
    const overlap = items2.filter((x) => items1.some((y) => y.id === x.id)).length;
    record("feed_page2", opp2.ok() && items2.length > 0, `n=${items2.length}`);
    record("feed_no_dup_across_pages", overlap === 0, `overlap=${overlap}`);
  }

  const count = await page.request.get(`${BASE}/api/opportunities/count`);
  const cj = await count.json();
  record("opportunities_count", count.ok(), `total=${cj.total} qualified=${cj.opportunitiesQualified} listable=${cj.listableVisible ?? cj.catalog?.listable}`);

  const hero = await page.request.get(`${BASE}/api/public/hero-deals`);
  const hj = await hero.json();
  record("hero_deals", hero.ok() && (hj.items?.length ?? 0) > 0, `items=${hj.items?.length ?? 0}`);

  const stats = await page.request.get(`${BASE}/api/public/catalog-stats`);
  record("catalog_stats", stats.ok(), `status=${stats.status()}`);

  const recent = await page.request.get(`${BASE}/api/listings/recent?limit=12`);
  const rj = await recent.json();
  const dash = JSON.stringify(rj.items ?? []).split("—").length - 1;
  record("recent_listings", recent.ok() && (rj.items?.length ?? 0) > 0, `n=${rj.items?.length} emDash=${dash}`);

  const health = await page.request.get(`${BASE}/api/health?lite=1`);
  const hj2 = await health.json();
  record("health", hj2.ok === true && hj2.db === true, `listable=${hj2.listableTrueCount}`);

  for (const path of ["/app/inicio", "/app/oportunidades", "/app/chollos", "/app/explorar?cp=28004", "/app/guardados"]) {
    const res = await page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded", timeout: 90_000 });
    record(`page${path.split("?")[0]}`, res?.status() === 200, `HTTP ${res?.status()}`);
  }

  await browser.close();
} catch (e) {
  report.ok = false;
  report.error = e instanceof Error ? e.message : String(e);
} finally {
  if (uid) await admin.auth.admin.deleteUser(uid).catch(() => {});
}

console.log(JSON.stringify(report, null, 2));
process.exit(report.ok ? 0 : 1);