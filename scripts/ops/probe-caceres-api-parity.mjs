import { chromium } from "playwright";
import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

loadJobEnv();
const BASE = (process.env.QA_BASE_URL ?? "https://radarinversion.com").replace(/\/$/, "");
const ID = "fb83fbac-28e0-484f-8142-e1caa5c9e045";

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});
const email = `caceres-${Date.now()}@radarinversion.com`;
const password = `Qa!${Date.now().toString(36)}9Aa`;
const { data: created } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
await admin.from("subscriptions").upsert(
  { user_id: created.user.id, plan: "plus", status: "active", provider: "caceres" },
  { onConflict: "user_id" }
);

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`${BASE}/iniciar-sesion?next=/app/inicio`, { waitUntil: "domcontentloaded", timeout: 90_000 });
await page.locator('input[type="email"]').first().fill(email);
await page.locator('input[type="password"]').first().fill(password);
await page.locator('button[type="submit"]').first().click();
await page.waitForURL(/\/app\//, { timeout: 90_000 });

let card = null;
let cursor = null;
for (let p = 0; p < 80 && !card; p++) {
  const path = cursor
    ? `/api/opportunities?limit=100&cp=10002&cursor=${encodeURIComponent(cursor)}`
    : "/api/opportunities?limit=100&cp=10002";
  const feed = await (await page.request.get(`${BASE}${path}`)).json();
  card = (feed.items ?? []).find((i) => i.id === ID) ?? null;
  cursor = feed.nextCursor;
  if (!cursor) break;
}
const list = await (await page.request.get(`${BASE}/api/listings/${ID}`)).json();
const sum = await (
  await page.request.post(`${BASE}/api/listings/summary`, { data: { ids: [ID], light: true } })
).json();
const opp = sum.summaries?.[ID]?.opportunity;

console.log(
  JSON.stringify(
    {
      id: ID,
      feed: card ? { score: card.score, discountPct: card.discountPct } : { missing: true },
      publicView: list.publicView
        ? { score: list.publicView.score, discountPct: list.publicView.discountPct }
        : null,
      summary: opp ? { score: opp.opportunityScore, discountPct: opp.discountPct } : null,
    },
    null,
    2
  )
);

await browser.close();
await admin.auth.admin.deleteUser(created.user.id).catch(() => {});