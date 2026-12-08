/**
 * Verifica thumbnail_url / thumbnailUrl en API (fallback por id solo si BD vacía).
 * node --env-file=apps/web/.env.local scripts/ops/probe-thumbnail-api.mjs [listingId]
 */
import { createClient } from "@supabase/supabase-js";
import { chromium } from "playwright";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

loadJobEnv();
const BASE = (process.env.QA_BASE_URL ?? "https://radarinversion.com").replace(/\/$/, "");
const argId = process.argv[2];

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

let id = argId;
if (!id) {
  const { data } = await admin
    .from("listings")
    .select("id, thumbnail_url")
    .eq("is_listable", true)
    .not("thumbnail_url", "is", null)
    .limit(1)
    .maybeSingle();
  id = data?.id;
}
if (!id) throw new Error("sin listing con thumbnail en BD");

const { data: row } = await admin
  .from("listings")
  .select("id, thumbnail_url, title, postal_code")
  .eq("id", id)
  .maybeSingle();

const email = `thumb-${Date.now()}@radarinversion.com`;
const password = `Qa!${Date.now().toString(36)}9Aa`;
const { data: created } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
await admin.from("subscriptions").upsert(
  { user_id: created.user.id, plan: "plus", status: "active", provider: "thumb" },
  { onConflict: "user_id" }
);

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`${BASE}/iniciar-sesion?next=/app/inicio`, { waitUntil: "domcontentloaded", timeout: 90_000 });
await page.locator('input[type="email"]').first().fill(email);
await page.locator('input[type="password"]').first().fill(password);
await page.locator('button[type="submit"]').first().click();
await page.waitForURL(/\/app\//, { timeout: 90_000 });

let feedItem = null;
let cursor = null;
let pages = 0;
while (!feedItem && pages < 80) {
  pages += 1;
  const path = cursor
    ? `/api/opportunities?limit=100&cursor=${encodeURIComponent(cursor)}`
    : "/api/opportunities?limit=100";
  const feedBody = await (await page.request.get(`${BASE}${path}`)).json();
  feedItem = (feedBody.items ?? []).find((i) => i.id === id) ?? null;
  cursor = feedBody.nextCursor;
  if (!cursor) break;
}

const out = {
  base: BASE,
  listingId: id,
  title: row?.title ?? null,
  dbThumbnailUrl: row?.thumbnail_url ?? null,
  feedPagesScanned: pages,
  feedItem: feedItem
    ? {
        thumbnailUrl: feedItem.thumbnailUrl ?? null,
        thumbnail_url: feedItem.thumbnail_url ?? null,
      }
    : { missing: true },
  dbMatchesApi:
    Boolean(row?.thumbnail_url) &&
    feedItem != null &&
    (feedItem.thumbnail_url === row.thumbnail_url ||
      feedItem.thumbnailUrl === row.thumbnail_url),
};

console.log(JSON.stringify(out, null, 2));
await browser.close();
await admin.auth.admin.deleteUser(created.user.id).catch(() => {});
process.exit(out.dbMatchesApi ? 0 : 1);