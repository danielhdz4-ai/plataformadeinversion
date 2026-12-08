/**
 * Paridad feed vs ficha en prod (Plus): Selva + muestra 200 ids del feed.
 * node --env-file=apps/web/.env.local scripts/ops/probe-parity-prod.mjs
 */
import { chromium } from "playwright";
import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

loadJobEnv();
const BASE = (process.env.QA_BASE_URL ?? "https://radarinversion.com").replace(/\/$/, "");
const SELVA = "93a9e2b5-03bb-40f9-9b87-ef1d724dbbe1";
/** CP real en BD (no 08019): escaparate zonal para paridad Selva. */
const SELVA_CP = "08020";

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const email = `parity-${Date.now()}@radarinversion.com`;
const password = `Qa!${Date.now().toString(36)}9Aa`;
const { data: created } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
await admin.from("subscriptions").upsert(
  { user_id: created.user.id, plan: "plus", status: "active", provider: "parity" },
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
  await page.waitForTimeout(2500);
  const ent = await (await page.request.get(`${BASE}/api/me/entitlements`)).json();
  if (ent.planId !== "plus") throw new Error(`entitlements plan=${ent.planId}`);

function pickMetrics(obj) {
  return {
    score: obj?.score ?? obj?.publicView?.score ?? obj?.opportunity?.opportunityScore,
    roi: obj?.roi ?? obj?.publicView?.roi ?? obj?.investment?.roi_gross,
    discountPct: obj?.discountPct ?? obj?.publicView?.discountPct ?? obj?.opportunity?.discountPct,
    discountVerified: obj?.discountVerified ?? obj?.publicView?.discountVerified,
    valuationMid: obj?.valuationMid ?? obj?.publicView?.valuationMid,
  };
}

const feedById = new Map();
let cursor = null;
let pages = 0;
let catalogListableTotal = null;
while (pages < 55) {
  const url = cursor
    ? `${BASE}/api/opportunities?limit=100&cursor=${encodeURIComponent(cursor)}`
    : `${BASE}/api/opportunities?limit=100`;
  const r = await page.request.get(url);
  if (!r.ok()) {
    console.error("opportunities_fail", r.status(), await r.text());
    break;
  }
  const b = await r.json();
  catalogListableTotal = b.catalogListableTotal ?? catalogListableTotal;
  for (const it of b.items ?? []) feedById.set(it.id, it);
  cursor = b.nextCursor;
  pages++;
  if (!cursor || feedById.size >= 220) break;
}

const listRes = await page.request.get(`${BASE}/api/listings/${SELVA}`);
const listingBody = await listRes.json();
const selvaCpRes = await page.request.get(
  `${BASE}/api/opportunities?limit=100&cp=${SELVA_CP}`
);
const selvaCpBody = await selvaCpRes.json();
const selvaFeedCard =
  (selvaCpBody.items ?? []).find((i) => i.id === SELVA) ?? feedById.get(SELVA) ?? null;

const selva = {
  feedNational: feedById.get(SELVA) ? pickMetrics(feedById.get(SELVA)) : { missing: true },
  feedZonalCp: selvaFeedCard
    ? pickMetrics(selvaFeedCard)
    : { missing: true, cp: SELVA_CP, status: selvaCpRes.status() },
  ficha: pickMetrics(listingBody?.publicView ?? listingBody),
  fichaStatus: listRes.status(),
  rawFeedZonal: selvaFeedCard
    ? {
        score: selvaFeedCard.score,
        roi: selvaFeedCard.roi,
        discountPct: selvaFeedCard.discountPct,
        discountVerified: selvaFeedCard.discountVerified,
        valuationMid: selvaFeedCard.valuationMid,
      }
    : null,
  rawFicha: listingBody?.publicView ?? null,
};

const sampleIds = [...feedById.keys()].slice(0, 200);
let mismatch = 0;
const mismatches = [];
for (const id of sampleIds) {
  const feedItem = feedById.get(id);
  const lr = await page.request.get(`${BASE}/api/listings/${id}`);
  if (!lr.ok()) continue;
  const lb = await lr.json();
  const a = pickMetrics(feedItem);
  const b = pickMetrics(lb.publicView ?? lb);
  if (a.score !== b.score || a.roi !== b.roi || a.discountPct !== b.discountPct) {
    mismatch++;
    if (mismatches.length < 8) mismatches.push({ id, feed: a, ficha: b });
  }
}

console.log(
  JSON.stringify(
    {
      base: BASE,
      selva,
      parity200: { checked: sampleIds.length, mismatch, mismatches },
      listableTotal: catalogListableTotal,
      feedPagesLoaded: pages,
      feedItemsCollected: feedById.size,
    },
    null,
    2
  )
);

await browser.close();
await admin.auth.admin.deleteUser(created.user.id).catch(() => {});
const selvaOk =
  selva.feedZonalCp.score === selva.ficha.score &&
  selva.feedZonalCp.roi === selva.ficha.roi &&
  selva.feedZonalCp.discountPct === selva.ficha.discountPct;
process.exit(mismatch > 0 || !selvaOk || sampleIds.length < 200 ? 1 : 0);