// Test end-to-end de la plataforma desplegada.
// Uso: node scripts/ops/e2e-smoke.mjs [baseUrl]
const BASE = process.argv[2] ?? "https://radarinversion.com";

const results = [];
function log(area, name, ok, detail = "") {
  results.push({ area, name, ok, detail: String(detail).slice(0, 180) });
  console.log(`${ok ? "PASS" : "FAIL"}  ${area.padEnd(16)} ${name}${detail ? "  → " + String(detail).slice(0, 160) : ""}`);
}

async function timed(url, init) {
  const t = Date.now();
  const res = await fetch(url, { ...init, redirect: "manual" });
  return { res, ms: Date.now() - t };
}

// ---------- 1. Páginas ----------
const pages = [
  "/",
  "/app",
  "/app/inicio",
  "/app/oportunidades",
  "/app/explorar",
  "/app/guardados",
  "/app/premium",
  "/app/calculator",
  "/app/scan",
  "/app/scan/nuevo",
];
for (const p of pages) {
  try {
    const { res, ms } = await timed(BASE + p);
    log("páginas", p, res.status === 200 && ms < 12000, `${res.status} ${ms}ms`);
  } catch (e) {
    log("páginas", p, false, e.message);
  }
}

// ---------- 2. APIs de datos ----------
const apis = [
  "/api/health",
  "/api/opportunities/count",
  "/api/platform/stats",
  "/api/listings/summary",
  "/api/public/hero-deals",
];
for (const a of apis) {
  try {
    const { res, ms } = await timed(BASE + a);
    const body = await res.text();
    let json = null;
    try {
      json = JSON.parse(body);
    } catch {}
    const hasError = json && (json.error || json.ok === false);
    log("apis", a, res.status === 200 && !hasError, `${res.status} ${ms}ms ${hasError ? body.slice(0, 100) : ""}`);
  } catch (e) {
    log("apis", a, false, e.message);
  }
}

// ---------- 3. Oportunidades: feed y filtros ----------
const oportunidadCasos = [
  ["sin filtros", ""],
  ["precio max 100k", "?maxPrice=100000"],
  ["precio 60k-90k", "?minPrice=60000&maxPrice=90000"],
  ["provincia Madrid", "?province=Madrid"],
  ["provincia Valencia", "?province=Valencia"],
  ["habitaciones 3", "?minBedrooms=3"],
  ["superficie min 80", "?minSqm=80"],
  ["orden por precio", "?sort=price"],
  ["combinado", "?maxPrice=150000&minBedrooms=2&province=Alicante"],
];
let baselineCount = null;
for (const [name, qs] of oportunidadCasos) {
  try {
    const { res, ms } = await timed(BASE + "/api/opportunities" + qs);
    const body = await res.text();
    let json = null;
    try {
      json = JSON.parse(body);
    } catch {}
    const items = json?.items ?? json?.results ?? json?.data ?? [];
    const count = Array.isArray(items) ? items.length : null;
    if (name === "sin filtros") baselineCount = count;
    const ok = res.status === 200 && Array.isArray(items) && count > 0;
    log("oportunidades", name, ok, `${res.status} ${ms}ms items=${count}`);
  } catch (e) {
    log("oportunidades", name, false, e.message);
  }
}
log("oportunidades", "línea base > 50", (baselineCount ?? 0) > 50, `items=${baselineCount}`);

// ---------- 4. Proxy de imágenes por portal ----------
const portalThumbs = {
  solvia: "https://cdnsolvproep.solvia.es/uploaded/img_D69FB074-9C15-4C4D-BEEE-C70123A639BB.722x503.jpg",
  "pisos.com": "https://fotos.imghs.net/mm-wp/1077/3230323631313132/651d298a-7bc8-4c7a",
  fotocasa: "https://static.fotocasa.es/images/ads/c2a9accd-9edd-47ca-9fbd-37ed8b0f",
  habitaclia: "https://static.habitaclia.com/al/1234.jpg",
  hipoges: "https://www.hipoges.com/wp-content/uploads/2024/01/inmueble.jpg",
};
for (const [portal, url] of Object.entries(portalThumbs)) {
  try {
    const { res, ms } = await timed(`${BASE}/api/image-proxy?u=${encodeURIComponent(url)}`);
    const ct = res.headers.get("content-type") ?? "";
    const ok = res.status === 200 && ct.startsWith("image/");
    log("imágenes", portal, ok, `${res.status} ${ct} ${ms}ms`);
  } catch (e) {
    log("imágenes", portal, false, e.message);
  }
}

// ---------- 5. Escáner ----------
try {
  const { res, ms } = await timed(BASE + "/api/scans", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ postalCode: "28001", radiusKm: 5 }),
  });
  const body = await res.text();
  log("escáner", "crear scan", res.status === 200 || res.status === 201 || res.status === 401, `${res.status} ${ms}ms ${body.slice(0, 120)}`);
} catch (e) {
  log("escáner", "crear scan", false, e.message);
}

// ---------- 6. Mapa ----------
for (const a of ["/api/map/listings?lat=40.4168&lon=-3.7038&radiusKm=5", "/api/map/listings-by-cp?cp=28001"]) {
  try {
    const { res, ms } = await timed(BASE + a);
    const body = await res.text();
    let json = null;
    try {
      json = JSON.parse(body);
    } catch {}
    const n = json?.items?.length ?? json?.listings?.length ?? json?.count ?? null;
    log("mapa", a.split("?")[0], res.status === 200, `${res.status} ${ms}ms n=${n}`);
  } catch (e) {
    log("mapa", a.split("?")[0], false, e.message);
  }
}

// ---------- Resumen ----------
const fails = results.filter((r) => !r.ok);
console.log(`\n=== ${results.length - fails.length}/${results.length} OK ===`);
if (fails.length) {
  console.log("FALLOS:");
  for (const f of fails) console.log(` - [${f.area}] ${f.name}: ${f.detail}`);
}
