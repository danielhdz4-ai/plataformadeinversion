/**
 * Cuántos listables entran al feed nacional (sin showcase) y en qué filtro caen los demás.
 * node --env-file=apps/web/.env.local scripts/ops/listable-feed-funnel.mjs
 */
import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

loadJobEnv();
const BASE = (process.env.QA_BASE_URL ?? "https://radarinversion.com").replace(/\/$/, "");

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

async function health() {
  const r = await fetch(`${BASE}/api/health?lite=1`);
  return r.json();
}

async function countFeedUnique(sessionFetch) {
  const seen = new Set();
  let cursor = null;
  let pages = 0;
  while (pages < 120) {
    pages += 1;
    const path = cursor
      ? `/api/opportunities?limit=100&cursor=${encodeURIComponent(cursor)}`
      : "/api/opportunities?limit=100";
    const b = await sessionFetch(path);
    for (const it of b.items ?? []) seen.add(it.id);
    cursor = b.nextCursor;
    if (!cursor) break;
  }
  return { unique: seen.size, pages };
}

const h = await health();
const listable = h.listableTrueCount ?? 0;

const { count: activeListable } = await admin
  .from("listings")
  .select("id", { count: "exact", head: true })
  .eq("status", "active")
  .eq("operation", "sale")
  .eq("is_listable", true);

const email = `funnel-${Date.now()}@radarinversion.com`;
const password = `Qa!${Date.now().toString(36)}9Aa`;
const { data: created } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
await admin.from("subscriptions").upsert(
  { user_id: created.user.id, plan: "plus", status: "active", provider: "funnel" },
  { onConflict: "user_id" }
);

const { chromium } = await import("playwright");
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`${BASE}/iniciar-sesion?next=/app/inicio`, { waitUntil: "domcontentloaded", timeout: 90_000 });
await page.locator('input[type="email"]').first().fill(email);
await page.locator('input[type="password"]').first().fill(password);
await page.locator('button[type="submit"]').first().click();
await page.waitForURL(/\/app\//, { timeout: 90_000 });

const feed = await countFeedUnique(async (path) => {
  const r = await page.request.get(`${BASE}${path}`);
  if (!r.ok()) throw new Error(`feed ${path} HTTP ${r.status()}`);
  return r.json();
});

const showcaseRes = await page.request.get(`${BASE}/api/opportunities?limit=100&showcase=1`);
const showcaseItems = (await showcaseRes.json()).items?.length ?? 0;

console.log(
  JSON.stringify(
    {
      base: BASE,
      healthListableTrueCount: listable,
      dbActiveListableCount: activeListable,
      feedUniqueIdsNoShowcase: feed.unique,
      feedPagesWalked: feed.pages,
      showcaseFirstPageItems: showcaseItems,
      under1000: feed.unique < 1000,
      note:
        feed.unique < 1000
          ? "Ejecutar auditoría SQL detallada (foto/frescura/rankable/publicView) — ver loadListableShowcasePage + getListingPublicViewFromRow"
          : "Feed nacional ≥1000 ids únicos recorribles por cursor",
      at: new Date().toISOString(),
    },
    null,
    2
  )
);

await browser.close();
await admin.auth.admin.deleteUser(created.user.id).catch(() => {});