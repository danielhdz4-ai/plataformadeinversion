/**
 * Solo regresiones obligatorias (rápido ~1–2 min).
 * node --env-file=apps/web/.env.local scripts/ops/probe-parity-mandatory-only.mjs
 */
import { chromium } from "playwright";
import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

loadJobEnv();
const BASE = (process.env.QA_BASE_URL ?? "https://radarinversion.com").replace(/\/$/, "");
const CASES = [
  { id: "fb83fbac-28e0-484f-8142-e1caa5c9e045", cp: "10002", label: "caceresPacheco" },
  { id: "93a9e2b5-03bb-40f9-9b87-ef1d724dbbe1", cp: "08020", label: "selva202" },
];

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});
const email = `mand-${Date.now()}@radarinversion.com`;
const pw = `Qa!${Date.now().toString(36)}9Aa`;
const { data: c } = await admin.auth.admin.createUser({ email, password: pw, email_confirm: true });
await admin.from("subscriptions").upsert({ user_id: c.user.id, plan: "plus", status: "active" }, { onConflict: "user_id" });

const br = await chromium.launch();
const page = await br.newPage();
await page.goto(`${BASE}/iniciar-sesion`, { timeout: 90_000 });
await page.locator('input[type="email"]').fill(email);
await page.locator('input[type="password"]').fill(pw);
await page.locator('button[type="submit"]').click();
await page.waitForURL(/\/app\//, { timeout: 90_000 });

const out = [];

for (const cas of CASES) {
  await page.goto(
    `${BASE}/app/oportunidades?cp=${cas.cp}&postalOnly=1&pmax=2500000&sort=score_desc`,
    { timeout: 90_000 }
  );
  await page.waitForResponse(
    (r) => r.url().includes("/api/opportunities") && r.url().includes(`cp=${cas.cp}`),
    { timeout: 60_000 }
  );
  const art = page.locator(`article[data-listing-id="${cas.id}"]`).first();
  if ((await art.count()) === 0) {
    out.push({ ...cas, ok: false, reason: "card_not_visible" });
    continue;
  }
  const card = await art.evaluate((el) => {
    const score = Number(el.querySelector('[data-testid="card-score"]')?.textContent?.trim() ?? "");
    const d = el.querySelector('[data-testid="card-discount-pct"]');
    const discountPct = d ? Number(d.getAttribute("data-discount-pct")) : null;
    return { score: Number.isFinite(score) ? score : null, discountPct };
  });
  await art.locator('[data-testid="card-score"]').click({ force: true });
  const dialog = page.locator('[aria-label^="Resumen:"]').first();
  await dialog.waitFor({ state: "visible", timeout: 45_000 });
  const modal = await dialog.evaluate((root) => {
    const m = root.textContent?.match(/(\d{1,3})\s*\/\s*100/);
    const score = m ? Number(m[1]) : Number(root.querySelector('[data-testid="ficha-score"]')?.getAttribute("data-score"));
    const d = root.querySelector('[data-testid="ficha-discount-pct"]');
    const discountPct = d ? Number(d.getAttribute("data-discount-pct")) : null;
    return { score: Number.isFinite(score) ? score : null, discountPct };
  });
  out.push({
    ...cas,
    ok: card.score === modal.score && card.discountPct === modal.discountPct,
    card,
    modal,
  });
  await page.keyboard.press("Escape");
}

console.log(JSON.stringify({ base: BASE, at: new Date().toISOString(), cases: out }, null, 2));
await br.close();
await admin.auth.admin.deleteUser(c.user.id).catch(() => {});
process.exit(out.every((x) => x.ok) ? 0 : 1);