#!/usr/bin/env node
/**
 * G9 en launch-gate: sesión Plus + results de scans propios o humo POST polígono válido.
 * node --env-file=apps/web/.env.local scripts/qa-scanners-gate.mjs
 */
import { chromium } from "playwright";
import { createClient } from "@supabase/supabase-js";

const BASE = (process.env.QA_BASE_URL ?? "https://radarinversion.com").replace(/\/$/, "");

const scanIds = (process.env.QA_SCAN_IDS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

function fail(msg) {
  console.error(`FAIL: ${msg}`);
  process.exitCode = 1;
}

/** Polígono pequeño Chamberí (~400 m). */
const SMALL_POLYGON = {
  type: "Polygon",
  coordinates: [
    [
      [-3.705, 40.434],
      [-3.698, 40.434],
      [-3.698, 40.438],
      [-3.705, 40.438],
      [-3.705, 40.434],
    ],
  ],
};

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  fail("falta Supabase service role");
  process.exit(1);
}

const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const email = `scan-gate-${Date.now()}@radarinversion.com`;
const password = `Qa!${Date.now().toString(36)}9Aa`;

const { data: created, error: ce } = await admin.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
});
if (ce) {
  fail(`createUser ${ce.message}`);
  process.exit(1);
}
const uid = created.user.id;
await admin.from("subscriptions").upsert(
  { user_id: uid, plan: "plus", status: "active", provider: "launch_gate_g9" },
  { onConflict: "user_id" }
);

const browser = await chromium.launch();
try {
  const page = await (await browser.newContext()).newPage();
  await page.goto(`${BASE}/iniciar-sesion?next=/app/scan/nuevo`, {
    waitUntil: "domcontentloaded",
    timeout: 90_000,
  });
  await page.locator('input[type="email"]').first().fill(email);
  await page.locator('input[type="password"]').first().fill(password);
  await page.locator('button[type="submit"]').first().click();
  await page.waitForURL(/\/app\//, { timeout: 90_000 });
  await page.waitForTimeout(3000);
  const ent = await (await page.request.get(`${BASE}/api/me/entitlements`)).json();
  if (ent.planId !== "plus") fail(`planId=${ent.planId}`);

  const listRes = await page.request.get(`${BASE}/api/scans`);
  if (!listRes.ok()) {
    fail(`GET /api/scans HTTP ${listRes.status()}`);
  } else {
    const listBody = await listRes.json();
    const rows = Array.isArray(listBody)
      ? listBody
      : Array.isArray(listBody.scans)
        ? listBody.scans
        : [];
    const mine = rows.filter((s) => s.status === "completed" && s.id);
    const toCheck =
      mine.length > 0
        ? mine.slice(0, 2).map((s) => s.id)
        : scanIds.slice(0, 2);

    let validated = 0;
    for (const id of toCheck) {
      const t0 = performance.now();
      const res = await page.request.get(`${BASE}/api/scans/${id}/results?view=map`);
      const ms = performance.now() - t0;
      if (res.status() === 403) continue;
      if (!res.ok()) {
        fail(`${id} results HTTP ${res.status()}`);
        continue;
      }
      const body = await res.json();
      const rt = body.resultTotal ?? 0;
      const pins = body.pins?.length ?? 0;
      const zt = body.zoneTotal ?? 0;
      if (ms > 8000) fail(`${id} results ${ms.toFixed(0)}ms`);
      if (zt > 0 && rt === 0) fail(`${id} resultTotal=0 zoneTotal=${zt}`);
      if (rt > 0 && pins !== rt) fail(`${id} pins ${pins} !== resultTotal ${rt}`);
      console.log("OK scan results", id, { ms: Math.round(ms), resultTotal: rt, zoneTotal: zt });
      validated++;
    }

    if (validated === 0) {
      const create = await page.request.post(`${BASE}/api/scans`, {
        data: { polygon: SMALL_POLYGON, operation: "buy_to_rent" },
      });
      if (create.status() >= 500) fail(`POST scan HTTP ${create.status()}`);
      else if (create.ok()) {
        const body = await create.json();
        const id = body.id ?? body.scan?.id;
        console.log("OK scan creado (humo)", id ?? "id?");
      } else {
        console.log("OK scan POST", create.status(), "(auth/límite esperado en humo)");
      }
    }
  }
} finally {
  await browser.close();
  await admin.auth.admin.deleteUser(uid).catch(() => {});
}