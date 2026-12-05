#!/usr/bin/env node
/**
 * PROMPT 16 — Puerta de lanzamiento (G1–G10) sobre producción.
 * node scripts/launch-gate.mjs
 */
import { spawn } from "node:child_process";
import { createClient } from "@supabase/supabase-js";

const BASE = (process.env.QA_BASE_URL ?? process.env.BASE_URL ?? "https://radarinversion.com").replace(
  /\/$/,
  ""
);

const BANNED_META = /\b(chollo|garantizado)\b/i;
const BANNED_ROI_CLAIM = /ROI\s+(neto\s+)?real/i;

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

function parity(a, b) {
  const keys = Object.keys(a);
  return keys.filter((k) => a[k] !== b[k]);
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
      if (error) examples.push(`RPC: ${error.message}`);
      else {
        rpcStats = mapRpc(data);
        const pubShape = {
          saleActiveTotal: a.saleActiveTotal,
          withAnalysis: a.withAnalysis,
          verifiedDiscount: a.verifiedDiscount,
          new7d: a.new7d,
          opportunitiesQualified: a.opportunitiesQualified,
          municipalities: a.municipalities,
        };
        const mm = parity(pubShape, rpcStats);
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
    const child = spawn("node", ["scripts/qa-realism.mjs"], {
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
  if (!process.env.QA_SCAN_IDS?.trim()) {
    record("G9", false, "QA_SCAN_IDS no configurado — escáner no verificado en CI", [
      "Configura QA_SCAN_IDS o ejecuta qa-scanners.mjs manualmente",
    ]);
    return;
  }
  const { code, out } = await new Promise((resolve) => {
    const child = spawn("node", ["scripts/qa-scanners.mjs"], {
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, QA_BASE_URL: BASE },
    });
    let o = "";
    child.stdout.on("data", (d) => (o += d));
    child.stderr.on("data", (d) => (o += d));
    child.on("close", (c) => resolve({ code: c ?? 1, out: o }));
  });
  record("G9", code === 0, code === 0 ? "qa-scanners OK" : "qa-scanners falló", out.split("\n").filter((l) => /FAIL/i.test(l)));
}

function stubRemaining() {
  for (const id of ["G6", "G8"]) {
    record(id, false, "Pendiente PR L3 — no verificado en launch-gate", ["Implementar en cursor/launch-gate-l3"]);
  }
}

async function main() {
  console.log("launch-gate", BASE, new Date().toISOString());
  await checkG1();
  const realism = await runQaRealism();
  mapRealismToG2G7(realism.code, realism.out);
  await checkG10();
  await checkG9();
  stubRemaining();

  const rows = Object.entries(gates).map(([id, g]) => ({
    criterio: id,
    estado: g.pass ? "PASS" : "FAIL",
    detalle: g.detail,
    ejemplos: g.examples.join(" | ") || "—",
  }));
  console.log("\n--- Tabla G1–G10 ---");
  console.table(rows);

  const anyFail = rows.some((r) => r.estado === "FAIL");
  if (anyFail) {
    console.error("\nlaunch-gate: FAIL — no autorizado lanzamiento comercial");
    process.exitCode = 1;
  } else {
    console.log("\nlaunch-gate: PASS en checks ejecutados");
  }
}

main();