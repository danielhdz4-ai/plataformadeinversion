import { chromium } from "playwright";
import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

loadJobEnv();
const BASE = "https://radarinversion.com";
const ID = "fb83fbac-28e0-484f-8142-e1caa5c9e045";
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});
const email = `cp1-${Date.now()}@radarinversion.com`;
const pw = `Qa!${Date.now().toString(36)}9Aa`;
const { data: c } = await admin.auth.admin.createUser({ email, password: pw, email_confirm: true });
await admin.from("subscriptions").upsert({ user_id: c.user.id, plan: "plus", status: "active" }, { onConflict: "user_id" });
const br = await chromium.launch();
const p = await br.newPage();
await p.goto(`${BASE}/iniciar-sesion`, { timeout: 90_000 });
await p.locator('input[type="email"]').fill(email);
await p.locator('input[type="password"]').fill(pw);
await p.locator('button[type="submit"]').click();
await p.waitForURL(/\/app\//, { timeout: 90_000 });
const api = await (await p.request.get(`${BASE}/api/opportunities?limit=100&cp=10002`)).json();
const hit = (api.items ?? []).find((i) => i.id === ID);
await p.goto(`${BASE}/app/oportunidades?cp=10002&postalOnly=1&pmax=2500000`, { timeout: 90_000 });
await p.waitForTimeout(6000);
const dom = await p.locator(`article[data-listing-id="${ID}"]`).count();
console.log(JSON.stringify({ apiHit: hit ? { score: hit.score, discount: hit.discountPct, thumb: hit.thumbnail_url ?? hit.thumbnailUrl } : null, domCount: dom, apiItems: api.items?.length }, null, 2));
await br.close();
await admin.auth.admin.deleteUser(c.user.id).catch(() => {});