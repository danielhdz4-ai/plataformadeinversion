/**
 * Subconjunto de launch-gate para CI (sin G9 escáner ni stubs L3).
 * No falla por gates no implementados; sí por salud/Stripe/KPIs públicos.
 */
import { spawn } from "node:child_process";

const BASE = (process.env.QA_BASE_URL ?? "https://radarinversion.com").replace(/\/$/, "");

async function checkHealth() {
  const res = await fetch(`${BASE}/api/health?lite=1`);
  if (!res.ok) throw new Error(`health HTTP ${res.status}`);
  const h = await res.json();
  const fails = [];
  if (!h.ok) fails.push("health.ok=false");
  if (!h.db) fails.push("health.db=false");
  const catalogSize = h.listingsCount ?? h.listableTrueCount ?? 0;
  if (catalogSize <= 0) fails.push(`listingsCount=${h.listingsCount} listable=${h.listableTrueCount}`);
  if (h.listableColumnReady && (h.listableTrueCount ?? 0) < 50) {
    fails.push(`listableTrueCount=${h.listableTrueCount}`);
  }
  return fails;
}

async function checkOpportunitiesLimit() {
  const res = await fetch(`${BASE}/api/opportunities?limit=-5`);
  if (res.status !== 400 && res.status !== 401) {
    return [`opportunities limit=-5 → HTTP ${res.status} (esperado 400/401)`];
  }
  return [];
}

function runNode(script) {
  return new Promise((resolve) => {
    const child = spawn("node", [script], {
      stdio: "inherit",
      env: { ...process.env, QA_BASE_URL: BASE },
    });
    child.on("close", (code) => resolve(code ?? 1));
  });
}

async function checkG1() {
  const res = await fetch(`${BASE}/api/public/catalog-stats`);
  if (!res.ok) return [`catalog-stats HTTP ${res.status}`];
  const a = await res.json();
  const b = await (await fetch(`${BASE}/api/public/catalog-stats`)).json();
  const keys = [
    "withAnalysis",
    "opportunitiesQualified",
    "saleActiveTotal",
    "municipalities",
  ];
  const fails = [];
  for (const k of keys) {
    if (a[k] !== b[k]) fails.push(`drift ${k}: ${a[k]} vs ${b[k]}`);
  }
  if (a.withAnalysis === 0 && a.saleActiveTotal > 0) fails.push("withAnalysis=0");
  return fails;
}

const all = [];
all.push(...(await checkHealth()));
all.push(...(await checkOpportunitiesLimit()));
all.push(...(await checkG1()));

const stripeCode = await runNode("scripts/qa-stripe-smoke.mjs");
if (stripeCode !== 0) all.push("qa-stripe-smoke");

if (all.length) {
  console.error("\nqa-launch-gate-ci: FAIL");
  for (const f of all) console.error(" -", f);
  process.exit(1);
}
console.log("\nqa-launch-gate-ci: PASS", BASE);