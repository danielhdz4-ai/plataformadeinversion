/**
 * Smoke Plus: usuario temporal con plan plus, login en prod y rutas clave.
 * node scripts/ops/qa-plus-smoke.mjs [baseUrl]
 */
import { chromium } from "playwright";
import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

loadJobEnv();

const BASE = (process.argv[2] ?? "https://radarinversion.com").replace(/\/$/, "");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error(JSON.stringify({ ok: false, error: "missing_supabase_creds" }));
  process.exit(1);
}

const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const email = `cursor-qa-plus-${Date.now()}@radarinversion.com`;
const password = `Qa!${Date.now().toString(36)}9Aa`;

const report = { base: BASE, checks: [], ok: true };

function record(name, pass, detail) {
  report.checks.push({ name, pass, detail });
  if (!pass) report.ok = false;
}

let uid = null;
try {
  const { data: created, error: ce } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (ce) throw new Error(`createUser: ${ce.message}`);
  uid = created.user.id;

  const { error: subErr } = await admin.from("subscriptions").upsert(
    {
      user_id: uid,
      plan: "plus",
      status: "active",
      provider: "qa_smoke",
      cancel_at_period_end: false,
    },
    { onConflict: "user_id" }
  );
  if (subErr) throw new Error(`subscription: ${subErr.message}`);

  const { data: subRow } = await admin.from("subscriptions").select("plan,status").eq("user_id", uid).single();
  record("subscription_row", subRow?.plan === "plus", JSON.stringify(subRow));

  const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email,
  });
  if (linkErr || !linkData?.properties?.action_link) {
    throw new Error(`generateLink: ${linkErr?.message ?? "no action_link"}`);
  }

  const browser = await chromium.launch();
  const ctx = await browser.newContext();
  const page = await ctx.newPage({ viewport: { width: 1400, height: 900 } });

  await page.goto(linkData.properties.action_link, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await page.waitForURL(/radarinversion\.com\/(app|inicio)/, { timeout: 60_000 }).catch(() => {});

  const entRes = await page.request.get(`${BASE}/api/me/entitlements`);
  const ent = await entRes.json().catch(() => ({}));
  record("entitlements_http", entRes.ok(), `status ${entRes.status()}`);
  record("plan_plus", ent.planId === "plus", `planId=${ent.planId}`);
  record("draw_zone", ent.canDrawScanZone === true, String(ent.canDrawScanZone));
  record("full_listing", ent.canViewFullListing === true, String(ent.canViewFullListing));

  const oppRes = await page.request.get(`${BASE}/api/opportunities?limit=8`);
  const oppBody = await oppRes.json().catch(() => ({}));
  const oppN = (oppBody.items ?? []).length;
  record("opportunities_feed", oppRes.ok() && oppN > 0, `status ${oppRes.status()} items=${oppN}`);

  const routes = [
    ["/app/explorar?cp=28004", "listings"],
    ["/app/oportunidades", ""],
    ["/app/chollos", ""],
    ["/app/scan", ""],
    ["/app/scan/nuevo", ""],
    ["/app/alertas", ""],
    ["/app/guardados", ""],
    ["/app/calculator", ""],
    ["/app/premium", "Plus"],
  ];
  for (const [path] of routes) {
    const res = await page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded", timeout: 90_000 });
    const status = res?.status() ?? 0;
    record(`page${path.split("?")[0]}`, status === 200, `HTTP ${status}`);
  }

  await page.goto(`${BASE}/app/explorar?cp=28004`, { timeout: 90_000 });
  let cards = 0;
  for (let i = 0; i < 50; i++) {
    cards = await page.locator('a[href*="/app/listings/"]').count();
    if (cards > 0) break;
    await page.waitForTimeout(400);
  }
  record("explorar_cards", cards >= 3, `cards=${cards}`);

  const mapBtn = page.getByRole("button", { name: "Mapa", exact: true });
  if (await mapBtn.count()) {
    await mapBtn.click();
    await page.waitForTimeout(1200);
    const mapEl = await page.locator(".maplibregl-map, .leaflet-container").count();
    record("explorar_mapa", mapEl > 0, `map widgets=${mapEl}`);
  } else {
    record("explorar_mapa", false, "botón Mapa no encontrado");
  }

  await page.goto(`${BASE}/app/scan/nuevo`, { timeout: 90_000 });
  const drawPlus = (await page.locator("text=Plus").count()) > 0;
  const nearMe = (await page.getByRole("button", { name: /cerca de mí|ubicación/i }).count()) > 0;
  record("scan_ui_plus_badges", drawPlus || nearMe, `plusLabels=${drawPlus} nearMe=${nearMe}`);

  await browser.close();
} catch (e) {
  report.ok = false;
  report.error = e instanceof Error ? e.message : String(e);
} finally {
  if (uid) await admin.auth.admin.deleteUser(uid).catch(() => {});
}

console.log(JSON.stringify(report, null, 2));
process.exit(report.ok ? 0 : 1);