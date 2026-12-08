import { chromium } from "playwright";
import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

loadJobEnv();
const BASE = "https://radarinversion.com";
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});
const email = `dbg${Date.now()}@radarinversion.com`;
const pw = `Qa!dbg9Aa`;
const { data: c } = await admin.auth.admin.createUser({ email, password: pw, email_confirm: true });
await admin.from("subscriptions").upsert({ user_id: c.user.id, plan: "plus", status: "active" }, { onConflict: "user_id" });
const br = await chromium.launch();
const p = await br.newPage();
await p.goto(`${BASE}/iniciar-sesion`, { timeout: 90_000 });
await p.locator('input[type="email"]').fill(email);
await p.locator('input[type="password"]').fill(pw);
await p.locator('button[type="submit"]').click();
await p.waitForURL(/\/app\//, { timeout: 90_000 });
await p.goto(`${BASE}/app/oportunidades`, { timeout: 90_000 });
await p.waitForSelector("article[data-listing-id]", { timeout: 90_000 });
await p.waitForTimeout(5000);
const id = await p.locator("article[data-listing-id]").first().getAttribute("data-listing-id");
const art = p.locator(`article[data-listing-id="${id}"]`);
await art.locator('[data-testid="card-score"]').click({ force: true });
await p.waitForTimeout(3000);
const dialogs = await p.locator('[aria-label^="Resumen:"]').count();
console.log(JSON.stringify({ id, dialogs }, null, 2));
await br.close();
await admin.auth.admin.deleteUser(c.user.id).catch(() => {});