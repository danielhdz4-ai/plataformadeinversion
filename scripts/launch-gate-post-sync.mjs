#!/usr/bin/env node
/**
 * Verificación post-sync P0 (umbrales acordados).
 * Requiere SUPABASE_SERVICE_ROLE_KEY para feed; QA_BASE_URL para chollos.
 */
import { createClient } from "@supabase/supabase-js";
import { spawnSync } from "node:child_process";

const BASE = (process.env.QA_BASE_URL ?? "https://radarinversion.com").replace(/\/$/, "");
const ENGINE = process.env.ENGINE_VERSION ?? "v2-shadow-0.4.2";
const AS363 = "ee6192ee-c8d8-4e7e-aac6-d61791295de9";
const TOP = Number(process.env.FEED_TOP ?? "100");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const fails = [];

function fail(msg) {
  fails.push(msg);
  console.error("FAIL", msg);
}

const { data: rows, error } = url && key
  ? await createClient(url, key)
      .from("listings")
      .select(
        "id, opportunity_engine_version, opportunity_discount_verified, opportunity_discount_pct, opportunity_data_confidence, listing_investment(roi_gross)"
      )
      .eq("status", "active")
      .eq("operation", "sale")
      .order("opportunity_score", { ascending: false, nullsFirst: false })
      .limit(TOP)
  : { data: null, error: { message: "sin credenciales" } };

if (error) fail(`feed query: ${error.message}`);
else {
  const versions = new Set();
  let verifiedBad = 0;
  let nullRoi = 0;
  for (const r of rows ?? []) {
    versions.add(r.opportunity_engine_version ?? "null");
    if (r.opportunity_discount_verified) {
      const conf = String(r.opportunity_data_confidence ?? "").toUpperCase();
      const disc = Number(r.opportunity_discount_pct);
      if (conf === "C" || disc > 30) verifiedBad++;
    }
    const inv = Array.isArray(r.listing_investment) ? r.listing_investment[0] : r.listing_investment;
    if (inv?.roi_gross == null) nullRoi++;
  }
  const badVersions = [...versions].filter((v) => v !== ENGINE && v !== "null");
  if (badVersions.length) fail(`feed mezcla versiones: ${[...versions].join(", ")} (esperado ${ENGINE})`);
  if (verifiedBad > 0) fail(`verificados con conf C o >30%: ${verifiedBad}`);
  const nullPct = ((nullRoi / Math.max(1, rows?.length ?? 0)) * 100).toFixed(1);
  if (nullRoi / Math.max(1, rows?.length ?? 0) >= 0.1) {
    fail(`ROI nulo en top ${TOP}: ${nullRoi} (${nullPct}% ≥ 10%)`);
  } else {
    console.log(`OK ROI nulo top ${TOP}: ${nullRoi} (${nullPct}%)`);
  }
}

if (url && key) {
  const verify = spawnSync(
    process.execPath,
    ["scripts/ops/verify-listing-opportunity.mjs", AS363],
    {
      env: { ...process.env, ENGINE_VERSION: ENGINE, LISTING_ID: AS363 },
      encoding: "utf8",
    }
  );
  const text = verify.stdout || "";
  if (text.includes('"discount_verified": true') || text.includes('"opportunity_discount_verified": true')) {
    fail("AS-363 sigue verificado");
  }
  if (text.includes('"valuation_mid":') && !text.includes('"valuation_mid": null')) {
    const m = text.match(/"valuation_mid":\s*(\d+)/);
    if (m && Number(m[1]) > 0) fail("AS-363 valuation_mid no nulo");
  }
  if (verify.status !== 0) fail(`verify-listing-opportunity exit ${verify.status}`);
  else console.log("OK AS-363 verify script");
}

const cookie = process.env.QA_SESSION_COOKIE?.trim();
let chollosFail = 0;
if (!cookie) {
  console.warn("SKIP chollos HTTP (falta QA_SESSION_COOKIE); comprobar /api/chollos en auditoría Plus");
} else {
  for (let i = 0; i < 20; i++) {
    const q =
      i % 3 === 0
        ? `${BASE}/api/chollos?limit=20`
        : i % 3 === 1
          ? `${BASE}/api/chollos?limit=12&priceMin=20000&priceMax=120000`
          : `${BASE}/api/chollos?limit=20&priceMax=80000`;
    try {
      const res = await fetch(q, { headers: { cookie } });
      if (res.status >= 500) {
        chollosFail++;
        fail(`chollos ${res.status} en intento ${i + 1}`);
      } else if (!res.ok) {
        chollosFail++;
        fail(`chollos ${res.status} en intento ${i + 1}`);
      }
    } catch (e) {
      chollosFail++;
      fail(`chollos error ${e.message}`);
    }
  }
  if (chollosFail === 0) console.log("OK chollos 20/20");
}

const parity = spawnSync(process.execPath, ["scripts/ops/catalog-stats-parity.mjs"], {
  env: process.env,
  encoding: "utf8",
});
if (parity.status !== 0) fail("catalog-stats-parity");

if (fails.length) {
  console.error("\nlaunch-gate-post-sync: FAIL", fails.length);
  process.exit(1);
}
console.log("\nlaunch-gate-post-sync: PASS");