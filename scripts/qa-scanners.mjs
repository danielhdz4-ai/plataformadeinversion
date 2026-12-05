#!/usr/bin/env node
/**
 * QA semanal escáner (PROMPT 14). Requiere BASE_URL y sesión válida o OPEN_ACCESS.
 *
 * node scripts/qa-scanners.mjs
 */
const BASE = (process.env.QA_BASE_URL ?? process.env.BASE_URL ?? "https://radarinversion.com").replace(
  /\/$/,
  ""
);

const ZONES = [
  { label: "Madrid 28013", operation: "buy_to_rent" },
  { label: "Chamberí", operation: "buy_to_rent" },
  { label: "Barcelona Sants", operation: "buy_to_rent" },
  { label: "Valencia", operation: "buy_to_rent" },
  { label: "Sevilla", operation: "buy_to_rent" },
  { label: "Málaga", operation: "buy_to_rent" },
  { label: "Gijón", operation: "buy_to_rent" },
  { label: "Soria", operation: "buy_to_rent" },
];

function fail(msg) {
  console.error(`FAIL: ${msg}`);
  process.exitCode = 1;
}

async function timedFetch(url, opts) {
  const t0 = performance.now();
  const res = await fetch(url, opts);
  const ms = performance.now() - t0;
  return { res, ms };
}

async function main() {
  console.log("qa-scanners skeleton — ajusta creación de polygon por zona");
  console.log("BASE", BASE, "zones", ZONES.length);

  const scanIds = (process.env.QA_SCAN_IDS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  await checkPolygonLimit();

  if (!scanIds.length) {
    console.log("Define QA_SCAN_IDS=id1,id2,... con escáneres ya ejecutados en prod.");
    return;
  }

  for (const id of scanIds) {
    const { res, ms } = await timedFetch(`${BASE}/api/scans/${id}/results?view=map`);
    if (!res.ok) {
      fail(`${id} results HTTP ${res.status}`);
      continue;
    }
  const body = await res.json();
    const rt = body.resultTotal ?? 0;
    const pins = body.pins?.length ?? 0;
    const zt = body.zoneTotal ?? 0;

    if (ms > 5000) fail(`${id} /results ${ms.toFixed(0)}ms > 5000`);
    if (zt > 0 && rt === 0) fail(`${id} resultTotal=0 con zoneTotal=${zt}`);
    if (rt > 0 && pins !== rt) fail(`${id} pins ${pins} !== resultTotal ${rt}`);
    if (zt === 1000 && rt === 0) fail(`${id} sospecha tope 1000: zoneTotal=1000 y sin resultados`);

    const listRes = await timedFetch(`${BASE}/api/scans/${id}/results?limit=50`);
    if (listRes.res.ok) {
      const listBody = await listRes.res.json();
      const top = (listBody.results ?? []).slice(0, 20);
      const rois = top.map((r) => r.roi_gross).filter((v) => v != null && v > 0);
      const uniq = new Set(rois.map((v) => Math.round(Number(v) * 100)));
      if (rois.length >= 10 && uniq.size <= 2) {
        fail(`${id} ≥10 top con ROI repetido (posible techo renta)`);
      }
    }

    console.log("OK", id, { ms: Math.round(ms), resultTotal: rt, pins, zoneTotal: zt });
  }
}

async function checkPolygonLimit() {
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
  const res = await fetch(`${BASE}/api/scans`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ polygon: huge, operation: "buy_to_rent" }),
  });
  if (res.status !== 400 && res.status !== 401 && res.status !== 402) {
    fail(`polígono enorme debería 400/401, got ${res.status}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});