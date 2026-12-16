/**
 * Paridad tarjeta ↔ ficha sobre 100 ids del feed de producción (medido en pantalla/red):
 *   score, discountPct, roi y rentEst idénticos (tolerancia 0).
 *
 * node --env-file=.env.local scripts/ops/probe-parity-100.mjs
 */
import { chromium } from "playwright";
import { createClient } from "@supabase/supabase-js";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../..");

function loadEnvFile(path) {
  const out = {};
  try {
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (!m) continue;
      out[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  } catch {
    /* */
  }
  return out;
}

const env = {
  ...loadEnvFile(join(repoRoot, ".env.local")),
  ...loadEnvFile(join(repoRoot, "apps/web/.env.local")),
  ...process.env,
};

const BASE = (env.QA_BASE_URL ?? "https://radarinversion.com").replace(/\/$/, "");
const URL_ = env.NEXT_PUBLIC_SUPABASE_URL;
const SR = env.SUPABASE_SERVICE_ROLE_KEY;

if (!URL_ || !SR) {
  console.error("Falta NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY");
  process.exit(2);
}

const admin = createClient(URL_, SR, { auth: { persistSession: false, autoRefreshToken: false } });

const { data: rows } = await admin
  .from("feed_showcase")
  .select("rank, listing_id, verified, score, discount_pct, roi_gross, rent_est, city, source_portal")
  .order("rank", { ascending: true })
  .limit(100);
const sample = rows ?? [];
console.log(
  `sample=${sample.length} madrid=${sample.filter((r) => r.city === "Madrid").length} fotocasa=${sample.filter((r) => r.source_portal === "fotocasa").length}`
);

const email = `qap-${Date.now()}-${Math.floor(Math.random() * 1e6)}@radarinversion.com`;
const password = `Qa!${Date.now().toString(36)}9Aa`;
const { data: created, error: createErr } = await admin.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
});
if (createErr || !created?.user) {
  console.error("auth create error", createErr?.message);
  process.exit(2);
}
await admin.from("subscriptions").upsert(
  { user_id: created.user.id, plan: "plus", status: "active", provider: "probe" },
  { onConflict: "user_id" }
);

const browser = await chromium.launch();
const ctx = await browser.newContext();
const page = await ctx.newPage();

await page.goto(`${BASE}/iniciar-sesion?next=/app/oportunidades`, {
  waitUntil: "domcontentloaded",
  timeout: 90_000,
});
await page.locator('input[type="email"]').first().fill(email);
await page.locator('input[type="password"]').first().fill(password);
await page.locator('button[type="submit"]').first().click();
await page.waitForURL(/\/app\//, { timeout: 90_000 });
await page.waitForTimeout(2000);

// 1) Feed HTTP (mismo cliente autenticado que la tarjeta que pinta el navegador).
const feedRes = await page.request.get(`${BASE}/api/opportunities?limit=100`);
if (!feedRes.ok()) {
  console.error(`feed HTTP ${feedRes.status} ${(await feedRes.text()).slice(0, 160)}`);
  await browser.close();
  await admin.auth.admin.deleteUser(created.user.id).catch(() => {});
  process.exit(1);
}
const feedJson = await feedRes.json();
const byId = new Map((feedJson.items ?? []).map((i) => [i.id, i]));

// 2) Recorrer 100 fichas y comparar contra la tarjeta del feed.
const ids = sample.map((r) => r.listing_id);
const CONCURRENCY = 8;
let idx = 0;
const results = [];
async function worker() {
  while (idx < ids.length) {
    const i = idx++;
    const id = ids[i];
    const feedItem = byId.get(id);
    const det = await page.request.get(`${BASE}/api/listings/${id}`);
    if (!det.ok()) {
      results[i] = { id, ok: false, reason: `HTTP ${det.status()}` };
      continue;
    }
    const j = await det.json();
    const pv = j.publicView ?? {};
    if (!feedItem) {
      results[i] = { id, ok: false, reason: "card_not_in_feed_page1" };
      continue;
    }
    const eq =
      feedItem.score === pv.score &&
      feedItem.discountPct === pv.discountPct &&
      feedItem.roi === pv.roi &&
      feedItem.rentEst === pv.rentEst;
    results[i] = {
      id,
      ok: eq,
      card: { s: feedItem.score, d: feedItem.discountPct, r: feedItem.roi, rent: feedItem.rentEst },
      ficha: { s: pv.score, d: pv.discountPct, r: pv.roi, rent: pv.rentEst },
    };
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));

const mismatches = results.filter((r) => !r.ok);
console.log(`feed items=${(feedJson.items ?? []).length}`);
for (const m of mismatches.slice(0, 12)) {
  console.log(
    `DIFF ${String(m.id).slice(0, 6)} card=${JSON.stringify(m.card)} ficha=${JSON.stringify(m.ficha)} ${m.reason ?? ""}`
  );
}
const checked = results.filter((r) => r.ok !== undefined && r.card).length;
console.log(
  `parity checked=${checked} mismatches=${mismatches.length} ${mismatches.length === 0 && checked === 100 ? "PASS" : "FAIL"}`
);

await browser.close();
await admin.auth.admin.deleteUser(created.user.id).catch(() => {});
process.exitCode = mismatches.length === 0 && checked === 100 ? 0 : 1;
