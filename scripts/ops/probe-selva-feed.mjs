import { chromium } from "playwright";
import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

loadJobEnv();
const BASE = (process.env.QA_BASE_URL ?? "https://radarinversion.com").replace(/\/$/, "");
const SELVA = "93a9e2b5-03bb-40f9-9b87-ef1d724dbbe1";
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const email = `selva-${Date.now()}@radarinversion.com`;
const password = `Qa!${Date.now().toString(36)}9Aa`;
const { data: created } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
await admin.from("subscriptions").upsert(
  { user_id: created.user.id, plan: "plus", status: "active", provider: "selva" },
  { onConflict: "user_id" }
);

const browser = await chromium.launch();
const page = await (await browser.newContext()).newPage();
await page.goto(`${BASE}/iniciar-sesion?next=/app/inicio`, { waitUntil: "domcontentloaded", timeout: 90_000 });
await page.locator('input[type="email"]').first().fill(email);
await page.locator('input[type="password"]').first().fill(password);
await page.locator('button[type="submit"]').first().click();
await page.waitForURL(/\/app\//, { timeout: 90_000 });
await page.waitForTimeout(2000);

let feed = null;
let cursor = null;
for (let p = 0; p < 40 && !feed; p++) {
  const url = cursor
    ? `${BASE}/api/opportunities?limit=100&cursor=${encodeURIComponent(cursor)}`
    : `${BASE}/api/opportunities?limit=100`;
  const b = await (await page.request.get(url)).json();
  feed = (b.items ?? []).find((i) => i.id === SELVA);
  cursor = b.nextCursor;
  if (!cursor) break;
}

const ficha = await (await page.request.get(`${BASE}/api/listings/${SELVA}`)).json();
const pv = ficha.publicView;

console.log(
  JSON.stringify(
    {
      feedFound: Boolean(feed),
      feed: feed
        ? {
            score: feed.score,
            roi: feed.roi,
            discountPct: feed.discountPct,
            valuationMid: feed.valuationMid,
            discountVerified: feed.discountVerified,
          }
        : null,
      ficha: pv
        ? {
            score: pv.score,
            roi: pv.roi,
            discountPct: pv.discountPct,
            valuationMid: pv.valuationMid,
            discountVerified: pv.discountVerified,
          }
        : null,
    },
    null,
    2
  )
);

await browser.close();
await admin.auth.admin.deleteUser(created.user.id).catch(() => {});