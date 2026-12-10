/**
 * Paridad visible (tolerancia 0): tarjeta en /app/oportunidades vs modal (ListingQuickView).
 * Incluye regresión Cáceres (Pacheco 16) y Selva de Mar 202.
 *
 * node --env-file=apps/web/.env.local scripts/ops/probe-parity-visible-50.mjs
 */
import { chromium } from "playwright";
import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

loadJobEnv();
const BASE = (process.env.QA_BASE_URL ?? "https://radarinversion.com").replace(/\/$/, "");

/** Cáceres — Calle Profesor Hernández Pacheco 16 (CP 10002, evidencia auditoría). */
const MANDATORY = {
  caceresPacheco: "fb83fbac-28e0-484f-8142-e1caa5c9e045",
  selva202: "93a9e2b5-03bb-40f9-9b87-ef1d724dbbe1",
};

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function cpForListing(id) {
  const { data } = await admin.from("listings").select("postal_code").eq("id", id).maybeSingle();
  const cp = data?.postal_code;
  return typeof cp === "string" && cp.length === 5 ? cp : null;
}

async function collectFeedIds(page, target) {
  const ids = [];
  const seen = new Set();
  let cursor = null;
  let pages = 0;
  let catalogListableTotal = null;
  while (ids.length < target && pages < 90) {
    pages += 1;
    const url = cursor
      ? `${BASE}/api/opportunities?limit=100&cursor=${encodeURIComponent(cursor)}`
      : `${BASE}/api/opportunities?limit=100`;
    const r = await page.request.get(url);
    if (!r.ok()) break;
    const b = await r.json();
    catalogListableTotal = b.catalogListableTotal ?? catalogListableTotal;
    for (const it of b.items ?? []) {
      if (seen.has(it.id)) continue;
      seen.add(it.id);
      ids.push(it.id);
      if (ids.length >= target) break;
    }
    cursor = b.nextCursor;
    if (!cursor) break;
  }
  return { ids, pages, catalogListableTotal };
}

function readCardMetrics(article) {
  const scoreEl = article.querySelector('[data-testid="card-score"]');
  const scoreText = scoreEl?.textContent?.trim() ?? "";
  const score = scoreText ? Number(scoreText) : null;
  const discEl = article.querySelector('[data-testid="card-discount-pct"]');
  const discountPct = discEl
    ? Number(discEl.getAttribute("data-discount-pct") ?? "")
    : null;
  const roiEl = article.querySelector('[data-testid="card-roi-pct"]');
  const roiPct = roiEl ? Number(roiEl.getAttribute("data-roi-pct") ?? "") : null;
  const rentEl = article.querySelector('[data-testid="card-rent-eur"]');
  const rentEur = rentEl ? Number(rentEl.getAttribute("data-rent-eur") ?? "") : null;
  return {
    score,
    discountPct: Number.isFinite(discountPct) ? discountPct : null,
    roiPct: Number.isFinite(roiPct) ? roiPct : null,
    rentEur: Number.isFinite(rentEur) ? rentEur : null,
  };
}

const email = `visparity-${Date.now()}@radarinversion.com`;
const password = `Qa!${Date.now().toString(36)}9Aa`;
const { data: created } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
await admin.from("subscriptions").upsert(
  { user_id: created.user.id, plan: "plus", status: "active", provider: "vis-parity" },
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

let ent = await (await page.request.get(`${BASE}/api/me/entitlements`)).json();
for (let i = 0; ent.planId !== "plus" && i < 12; i++) {
  await page.waitForTimeout(1500);
  ent = await (await page.request.get(`${BASE}/api/me/entitlements`)).json();
}
if (ent.planId !== "plus") throw new Error(`entitlements plan=${ent.planId}`);

const feedCollect = await collectFeedIds(page, 48);

await page.goto(`${BASE}/app/oportunidades?pmax=2500000&sort=score_desc`, {
  waitUntil: "domcontentloaded",
  timeout: 90_000,
});
await page.waitForSelector("article[data-listing-id]", { timeout: 120_000 });
await page.waitForTimeout(5000);

async function domListingIds() {
  return page.locator("article[data-listing-id]").evaluateAll((els) =>
    els.map((e) => e.getAttribute("data-listing-id")).filter((x) => Boolean(x))
  );
}

async function loadMoreUntilFound(mandatoryId, maxClicks = 60) {
  for (let i = 0; i < maxClicks; i++) {
    const ids = await domListingIds();
    if (ids.includes(mandatoryId)) return true;
    const more = page.getByRole("button", { name: /Cargar más pisos/i });
    if ((await more.count()) === 0) break;
    await more.click();
    await page.waitForTimeout(2200);
  }
  return (await domListingIds()).includes(mandatoryId);
}

async function collectDomIds(target, maxClicks = 12) {
  const seen = [];
  for (let click = 0; click <= maxClicks; click++) {
    for (const id of await domListingIds()) {
      if (!seen.includes(id)) seen.push(id);
      if (seen.length >= target) return seen;
    }
    const more = page.getByRole("button", { name: /Cargar más pisos/i });
    if ((await more.count()) === 0) break;
    await more.click();
    await page.waitForTimeout(2000);
  }
  return seen;
}

for (const mid of Object.values(MANDATORY)) {
  await loadMoreUntilFound(mid, 70);
}

let ids = await collectDomIds(50, 28);
for (const mid of Object.values(MANDATORY)) {
  if (!ids.includes(mid) && (await domListingIds()).includes(mid)) ids.unshift(mid);
}
ids = [...new Set(ids)].slice(0, 50);

async function articleFor(id) {
  const article = page.locator(`article[data-listing-id="${id}"]`).first();
  if ((await article.count()) === 0) return null;
  await article.scrollIntoViewIfNeeded().catch(() => undefined);
  return article;
}

const results = [];
let failures = 0;

async function checkOne(id, { mandatory = false, postalCp = null } = {}) {
  if (postalCp) {
    await page.goto(
      `${BASE}/app/oportunidades?cp=${postalCp}&postalOnly=1&pmax=2500000&sort=score_desc`,
      { waitUntil: "domcontentloaded", timeout: 90_000 }
    );
    await page.waitForResponse(
      (r) => r.url().includes("/api/opportunities") && r.url().includes(`cp=${postalCp}`),
      { timeout: 90_000 }
    );
    await page.waitForSelector("article[data-listing-id]", { timeout: 120_000 });
    await page.waitForTimeout(2000);
  }
  const cp = (await cpForListing(id)) ?? null;
  const article = await articleFor(id);
  if (!article) {
    failures += 1;
    results.push({ id, ok: false, reason: "card_not_visible", cp, mandatory });
    return;
  }

  try {
  const card = await article.evaluate(readCardMetrics);
  if (card.score == null) {
    results.push({ id, cp, ok: true, skipped: true, reason: "no_score_ring", mandatory });
    return;
  }
  const ring = article.locator('[data-testid="card-score"]');
  if ((await ring.count()) > 0) await ring.click({ force: true });
  else await article.click({ position: { x: 24, y: 24 }, force: true });
  const dialog = page.locator('[aria-label^="Resumen:"]').first();
  await dialog.waitFor({ state: "visible", timeout: 60_000 });
  await page.waitForTimeout(800);
  const modal = await dialog.evaluate((root) => {
    const scoreEl = root.querySelector('[data-testid="ficha-score"]');
    const scoreAttr = scoreEl?.getAttribute("data-score");
    let score =
      scoreAttr != null && scoreAttr !== "" && Number.isFinite(Number(scoreAttr))
        ? Number(scoreAttr)
        : null;
    if (score == null) {
      const m = root.textContent?.match(/(\d{1,3})\s*\/\s*100/);
      if (m) score = Number(m[1]);
    }
    const discEl = root.querySelector('[data-testid="ficha-discount-pct"]');
    let discountPct = discEl
      ? Number(discEl.getAttribute("data-discount-pct") ?? "")
      : null;
    if (!Number.isFinite(discountPct)) discountPct = null;
    const roiEl = root.querySelector('[data-testid="ficha-roi-pct"]');
    const roiPct = roiEl ? Number(roiEl.getAttribute("data-roi-pct") ?? "") : null;
    const rentEl = root.querySelector('[data-testid="ficha-rent-eur"]');
    const rentEur = rentEl ? Number(rentEl.getAttribute("data-rent-eur") ?? "") : null;
    return {
      score: Number.isFinite(score) ? score : null,
      discountPct,
      roiPct: Number.isFinite(roiPct) ? roiPct : null,
      rentEur: Number.isFinite(rentEur) ? rentEur : null,
    };
  });

  const scoreOk = card.score === modal.score;
  const discOk = card.discountPct === modal.discountPct;
  const roiOk =
    card.roiPct == null && modal.roiPct == null ? true : card.roiPct === modal.roiPct;
  const rentOk =
    card.rentEur == null && modal.rentEur == null ? true : card.rentEur === modal.rentEur;
  const ok = scoreOk && discOk && roiOk && rentOk;
  if (!ok) failures += 1;
  results.push({
    id,
    cp,
    ok,
    card,
    modal,
    scoreOk,
    discOk,
    roiOk,
    rentOk,
    mandatory,
  });

  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
  } catch (e) {
    failures += 1;
    results.push({
      id,
      cp,
      ok: false,
      reason: "modal_error",
      error: e instanceof Error ? e.message : String(e),
      mandatory,
    });
  }
}

for (const id of ids) {
  await checkOne(id);
}

await checkOne(MANDATORY.caceresPacheco, { mandatory: true, postalCp: "10002" });
await checkOne(MANDATORY.selva202, { mandatory: true, postalCp: "08020" });

const out = {
  base: BASE,
  checked: results.length,
  failures,
  mandatory: {
    caceresPacheco: results.find((r) => r.id === MANDATORY.caceresPacheco) ?? null,
    selva202: results.find((r) => r.id === MANDATORY.selva202) ?? null,
  },
  failed: results.filter((r) => !r.ok).slice(0, 12),
  feedMeta: feedCollect,
  at: new Date().toISOString(),
};

console.log(JSON.stringify(out, null, 2));
await browser.close();
await admin.auth.admin.deleteUser(created.user.id).catch(() => {});

const tested = results.filter((r) => !r.skipped);
const mandatoryOk =
  out.mandatory.caceresPacheco?.ok === true && out.mandatory.selva202?.ok === true;
process.exit(
  failures > 0 || !mandatoryOk || tested.length < 50 ? 1 : 0
);