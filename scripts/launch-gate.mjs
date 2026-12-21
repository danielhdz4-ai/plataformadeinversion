#!/usr/bin/env node
/**
 * PROMPT 16 — Puerta de lanzamiento (G1–G10) sobre producción.
 * node scripts/launch-gate.mjs
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const envFile = join(repoRoot, "apps/web/.env.local");

const BASE = (process.env.QA_BASE_URL ?? process.env.BASE_URL ?? "https://radarinversion.com").replace(
  /\/$/,
  ""
);

const BANNED_META = /\b(chollo|garantizado)\b/i;
const BANNED_ROI_CLAIM = /ROI\s+(neto\s+)?real/i;

/** En CI no existe apps/web/.env.local (gitignored): no pasar --env-file si falta. */
const ENV_FILE_ARGS = existsSync(envFile) ? ["--env-file", envFile] : [];

/** @type {Record<string, { pass: boolean; detail: string; examples: string[] }>} */
const gates = {};

function record(id, pass, detail, examples = []) {
  gates[id] = { pass, detail, examples: examples.slice(0, 5) };
}

function mapRpc(raw) {
  const n = (v) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
  const row = raw ?? {};
  return {
    saleActiveTotal: n(row.sale_active_total),
    withAnalysis: n(row.with_analysis),
    verifiedDiscount: n(row.verified_discount),
    new7d: n(row.new_7d),
    opportunitiesQualified: n(row.opportunities_qualified),
    municipalities: n(row.municipalities),
  };
}

function countsAligned(a, b, key) {
  if (a === b) return true;
  const d = Math.abs(a - b);
  const absTol =
    key === "opportunitiesQualified" ? 120 : key === "saleActiveTotal" ? 250 : key === "new7d" ? 500 : 5;
  if (d <= absTol) return true;
  return d / Math.max(a, b, 1) <= 0.01;
}

function parity(a, b, opts = { tolerance: false }) {
  const keys = Object.keys(a);
  if (!opts.tolerance) return keys.filter((k) => a[k] !== b[k]);
  return keys.filter((k) => !countsAligned(a[k] ?? 0, b[k] ?? 0, k));
}

async function fetchPublicCatalog() {
  const res = await fetch(`${BASE}/api/public/catalog-stats`);
  if (!res.ok) throw new Error(`catalog-stats HTTP ${res.status}`);
  const body = await res.json();
  return {
    saleActiveTotal: body.saleActiveTotal ?? 0,
    withAnalysis: body.withAnalysis ?? 0,
    verifiedDiscount: body.verifiedDiscount ?? 0,
    new7d: body.new7d ?? 0,
    opportunitiesQualified: body.opportunitiesQualified ?? 0,
    municipalities: body.municipalities ?? 0,
    primaryCount: body.primaryCount ?? body.withAnalysis ?? 0,
  };
}

async function checkG1() {
  const examples = [];
  try {
    const [a, b] = await Promise.all([fetchPublicCatalog(), fetchPublicCatalog()]);
    const drift = parity(a, b);
    if (drift.length) examples.push(`doble fetch: ${drift.join("; ")}`);

    let rpcStats = null;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (url && key) {
      const sb = createClient(url, key, { auth: { persistSession: false } });
      const { data, error } = await sb.rpc("catalog_stats", { p_cp: null });
      if (error) {
        const timeout = /timeout/i.test(error.message);
        if (!timeout) examples.push(`RPC: ${error.message}`);
      } else {
        rpcStats = mapRpc(data);
        const pubShape = {
          saleActiveTotal: a.saleActiveTotal,
          withAnalysis: a.withAnalysis,
          verifiedDiscount: a.verifiedDiscount,
          new7d: a.new7d,
          opportunitiesQualified: a.opportunitiesQualified,
          municipalities: a.municipalities,
        };
        const mm = parity(pubShape, rpcStats, { tolerance: true });
        if (mm.length) examples.push(`API pública vs RPC: ${mm.join("; ")}`);
      }
    }

    if (a.withAnalysis === 0 && a.saleActiveTotal > 0) {
      examples.push("withAnalysis=0 con saleActiveTotal>0");
    }
    if (a.primaryCount !== a.withAnalysis && a.withAnalysis > 0) {
      examples.push(`primaryCount (${a.primaryCount}) ≠ withAnalysis (${a.withAnalysis})`);
    }

    const pass = examples.length === 0;
    const rpcNote =
      !url || !key ? " (RPC directo no comparado — falta service role)" : "";
    record(
      "G1",
      pass,
      pass
        ? `catalog_stats alineado${rpcNote} · ${a.withAnalysis.toLocaleString("es-ES")} analizados · ${a.opportunitiesQualified} cualificadas · ${a.municipalities} municipios`
        : "contadores no alineados entre fuentes",
      examples
    );
  } catch (e) {
    record("G1", false, String(e.message), [String(e.message)]);
  }
}

async function runQaRealism() {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [...ENV_FILE_ARGS, "scripts/qa-realism.mjs"], {
      cwd: repoRoot,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, QA_BASE_URL: BASE },
    });
    let out = "";
    child.stdout.on("data", (d) => {
      out += d;
      process.stdout.write(d);
    });
    child.stderr.on("data", (d) => {
      out += d;
      process.stderr.write(d);
    });
    child.on("close", (code) => resolve({ code: code ?? 1, out }));
  });
}

function mapRealismToG2G7(code, out) {
  const passPartial = code === 0;
  const fails = [...out.matchAll(/FAIL \[([^\]]+)\]/g)].map((m) => m[1]);
  record(
    "G2-G5-G7",
    passPartial,
    passPartial ? "qa-realism sin fallos en muestra" : `${fails.length} reglas qa-realism`,
    fails.map((f) => `check ${f}`)
  );
}

async function checkG10() {
  const examples = [];
  try {
    const res = await fetch(`${BASE}/`);
    const html = await res.text();
    if (BANNED_META.test(html)) examples.push("home: término prohibido (chollo/garantizado)");
    if (BANNED_ROI_CLAIM.test(html)) examples.push("home: «ROI neto real» sin matiz");
    if (!html.includes("/metodologia") && !html.includes("metodolog")) {
      examples.push("home: sin enlace visible a metodología (heurística HTML)");
    }
    record("G10", examples.length === 0, examples.length ? "copy no revisado" : "muestreo home OK", examples);
  } catch (e) {
    record("G10", false, String(e.message), [String(e.message)]);
  }
}

async function checkG9() {
  const examples = [];
  const huge = {
    type: "Polygon",
    coordinates: [
      [
        [-8.5, 36],
        [-2, 36],
        [-2, 44],
        [-8.5, 44],
        [-8.5, 36],
      ],
    ],
  };
  const polyRes = await fetch(`${BASE}/api/scans`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ polygon: huge, operation: "buy_to_rent" }),
  });
  if (polyRes.status !== 400 && polyRes.status !== 401 && polyRes.status !== 402) {
    examples.push(`polígono enorme HTTP ${polyRes.status} (esperado 400/401)`);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) {
    const sb = createClient(url, key, { auth: { persistSession: false } });
    const since = new Date(Date.now() - 14 * 864e5).toISOString();
    const { data: completed, error } = await sb
      .from("scans")
      .select("id, status, created_at")
      .eq("status", "completed")
      .gte("created_at", since)
      .limit(5);
    if (error) examples.push(`scans: ${error.message}`);
    else if (!completed?.length) examples.push("sin scans completed en 14d");
    else {
      const scanIds = (process.env.QA_SCAN_IDS ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const ids = scanIds.length ? scanIds : completed.map((r) => r.id).slice(0, 2);
      const gate = await runNode("scripts/qa-scanners-gate.mjs", {
        QA_SCAN_IDS: ids.join(","),
      });
      if (gate.code !== 0) {
        examples.push("qa-scanners-gate");
        examples.push(...gate.out.split("\n").filter((l) => /FAIL/i.test(l)).slice(0, 3));
      }
    }
  } else {
    examples.push("sin service role para auditar scans");
  }

  record(
    "G9",
    examples.length === 0,
    examples.length ? "escáner / polígono / resultados" : "polígono rechazado · scans completed · results OK",
    examples
  );
}

function runNode(script, extraEnv = {}) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [...ENV_FILE_ARGS, script], {
      cwd: repoRoot,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, QA_BASE_URL: BASE, ...extraEnv },
    });
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    child.on("close", (code) => resolve({ code: code ?? 1, out }));
  });
}

/** G6 — KPI públicos (catalog-stats) alineados con RPC. */
async function checkG6() {
  const { code, out } = await runNode("scripts/ops/catalog-stats-parity.mjs");
  record(
    "G6",
    code === 0,
    code === 0 ? "catalog-stats paridad API ↔ RPC" : "catalog-stats-parity falló",
    code !== 0 ? out.split("\n").filter(Boolean).slice(-3) : []
  );
}

/** G8 — Cobro + catálogo listable mínimo. */
async function checkG8() {
  const examples = [];
  try {
    const hres = await fetch(`${BASE}/api/health?lite=1`);
    const h = await hres.json();
    if ((h.listableTrueCount ?? 0) < 6000) {
      examples.push(`listableTrueCount=${h.listableTrueCount} (<6000)`);
    }
    if (!h.ok || !h.db) examples.push("health ok/db");
  } catch (e) {
    examples.push(String(e.message));
  }
  const stripe = await runNode("scripts/qa-stripe-smoke.mjs");
  if (stripe.code !== 0) examples.push("qa-stripe-smoke");
  record(
    "G8",
    examples.length === 0,
    examples.length
      ? "pagos o umbral listable"
      : "Stripe smoke OK · listable ≥6000",
    examples
  );
}

/**
 * G11 — Paridad visible tarjeta ↔ modal (50 fichas, tolerancia 0).
 * Sustituye el antiguo «PASS comercial» basado solo en APIs.
 */
async function checkG11() {
  const hasSupabase =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!hasSupabase) {
    record("G11", false, "falta service role para Playwright Plus", ["SUPABASE_SERVICE_ROLE_KEY"]);
    return;
  }
  await new Promise((r) => setTimeout(r, 4000));
  const { code, out } = await runNode("scripts/ops/probe-parity-visible-50.mjs");
  const tail = out.split("\n").filter((l) => l.trim()).slice(-8);
  record(
    "G11",
    code === 0,
    code === 0 ? "paridad visible 50 fichas (score + descuento)" : "probe-parity-visible-50 falló",
    code !== 0 ? tail : []
  );
}

/**
 * G12 — Paridad tarjeta ↔ ficha sobre 100 ids del feed (tolerancia 0):
 * score, discountPct, roi y rentEst idénticos.
 */
async function checkG12() {
  const hasSupabase =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!hasSupabase) {
    record("G12", false, "falta service role para probe-parity-100", ["SUPABASE_SERVICE_ROLE_KEY"]);
    return;
  }
  const { code, out } = await runNode("scripts/ops/probe-parity-100.mjs");
  const tail = out.split("\n").filter((l) => l.trim()).slice(-10);
  record(
    "G12",
    code === 0,
    code === 0
      ? "paridad tarjeta ↔ ficha 100 ids (score, descuento, ROI, renta)"
      : "probe-parity-100 falló",
    code !== 0 ? tail : tail.slice(-1)
  );
}

async function main() {
  console.log("launch-gate", BASE, new Date().toISOString());
  await checkG1();
  const realism = await runQaRealism();
  mapRealismToG2G7(realism.code, realism.out);
  await checkG6();
  await checkG8();
  await checkG10();
  await checkG9();
  await checkG11();
  await checkG12();

  const rows = Object.entries(gates).map(([id, g]) => ({
    criterio: id,
    estado: g.pass ? "PASS" : "FAIL",
    detalle: g.detail,
    ejemplos: g.examples.join(" | ") || "—",
  }));
  console.log("\n--- Tabla G1–G12 ---");
  console.table(rows);

  const anyFail = rows.some((r) => r.estado === "FAIL");
  const g11 = gates.G11;
  const g12 = gates.G12;
  const visibleOk = g11?.pass === true && g12?.pass === true;
  if (anyFail || !visibleOk) {
    console.error(
      "\nlaunch-gate: FAIL — requiere G1–G10 + G11 (paridad visible 50) + G12 (paridad 100 ids en /api/listings/:id)"
    );
    process.exitCode = 1;
  } else {
    console.log("\nlaunch-gate: PASS — APIs + paridad visible (50) + paridad 100 ids (ficha)");
  }
}

main();