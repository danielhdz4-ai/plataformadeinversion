/**
 * Verifica thumbnail_url / thumbnailUrl en API (ítem presente en feed nacional).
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

let id = argId;
let feedItem = null;
const firstFeed = await (await page.request.get(`${BASE}/api/opportunities?limit=100`)).json();
if (!id) {
  feedItem =
    (firstFeed.items ?? []).find((i) => i.thumbnail_url || i.thumbnailUrl) ??
    (firstFeed.items ?? [])[0] ??
    null;
  id = feedItem?.id;
} else {
  feedItem = (firstFeed.items ?? []).find((i) => i.id === id) ?? null;
}
if (!id) throw new Error("sin ítems en feed nacional");

const { data: row } = await admin
  .from("listings")
  .select("id, thumbnail_url, title, postal_code")
  .eq("id", id)
  .maybeSingle();

const out = {
  base: BASE,
  listingId: id,
  title: row?.title ?? feedItem?.title ?? null,
  dbThumbnailUrl: row?.thumbnail_url ?? null,
  feedItem: feedItem
    ? {
        thumbnailUrl: feedItem.thumbnailUrl ?? null,
        thumbnail_url: feedItem.thumbnail_url ?? null,
      }
    : { missing: true },
  dbMatchesApi:
    feedItem != null &&
    (feedItem.thumbnail_url != null || feedItem.thumbnailUrl != null) &&
    (!row?.thumbnail_url ||
      feedItem.thumbnail_url === row.thumbnail_url ||
      feedItem.thumbnailUrl === row.thumbnail_url),
};

console.log(JSON.stringify(out, null, 2));
await browser.close();
await admin.auth.admin.deleteUser(created.user.id).catch(() => {});
process.exit(out.dbMatchesApi ? 0 : 1);