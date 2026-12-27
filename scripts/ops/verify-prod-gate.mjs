#!/usr/bin/env node
/**
 * verify-prod-gate.mjs — Puerta de calidad contra PRODUCCIÓN (Radar Inversión).
 * Sin dependencias. Node >= 18.
 *
 * Uso:
 *   node --env-file=.env.local scripts/ops/verify-prod-gate.mjs
 *
 * Variables:
 *   SITE_URL                       (def. https://radarinversion.com)
 *   PLUS_COOKIE                    cabecera Cookie completa de una sesión Plus (DevTools > Application > Cookies,
 *                                  o Network > cualquier /api/* > Request Headers > cookie). Sin ella se saltan los checks con sesión.
 *   NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY   para el check de bloqueo anónimo
 *   FEED_MIN (def. 300) · FEED_PORTAL_MAX_PCT (def. 60) · CHOLLOS_MIN (def. 15)
 *   DISC_MIN (def. 5) · ROI_CAP (def. 7.8) · MAP_COLD_FAIL_MS (def. 20000)
 *   ALLOW_COPY=1                   desactiva el check de copy de planes
 *
 * Salida: tabla PASS/WARN/FAIL/SKIP y código de salida 1 si hay algún FAIL.
 */
import { writeFileSync } from 'node:fs';

const SITE = (process.env.SITE_URL || 'https://radarinversion.com').replace(/\/$/, '');
const COOKIE = process.env.PLUS_COOKIE || '';
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const FEED_MIN = Number(process.env.FEED_MIN || 300);
const FEED_PORTAL_MAX_PCT = Number(process.env.FEED_PORTAL_MAX_PCT || 60);
const CHOLLOS_MIN = Number(process.env.CHOLLOS_MIN || 15);
const DISC_MIN = Number(process.env.DISC_MIN || 5);
const ROI_CAP = Number(process.env.ROI_CAP || 7.8);
const MAP_COLD_FAIL_MS = Number(process.env.MAP_COLD_FAIL_MS || 20000);

const results = [];
const ICON = { PASS: '✅', FAIL: '❌', WARN: '⚠️ ', SKIP: '⏭️ ' };
function rec(status, id, msg) {
  results.push({ status, id, msg });
  console.log(`${ICON[status]} [${id}] ${msg}`);
}
const pass = (id, m) => rec('PASS', id, m);
const fail = (id, m) => rec('FAIL', id, m);
const warn = (id, m) => rec('WARN', id, m);
const skip = (id, m) => rec('SKIP', id, m);

async function get(path, { cookie = false, headers = {}, redirect = 'follow', timeout = 45000 } = {}) {
  const url = path.startsWith('http') ? path : SITE + path;
  const h = { ...headers };
  if (cookie && COOKIE) h.cookie = COOKIE;
  const t0 = Date.now();
  const res = await fetch(url, { headers: h, redirect, signal: AbortSignal.timeout(timeout) });
  const text = await res.text();
  const ms = Date.now() - t0;
  let _json;
  return {
    res, ms, text, status: res.status,
    header: (k) => res.headers.get(k),
    json() { if (_json === undefined) { try { _json = JSON.parse(text); } catch { _json = null; } } return _json; },
  };
}
const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const near = (a, b, tol) => num(a) !== null && num(b) !== null && Math.abs(a - b) <= tol;
const pct = (n, d) => (d ? Math.round((1000 * n) / d) / 10 : 0);
const stripHtml = (html) =>
  html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

async function safe(id, fn) {
  try { await fn(); } catch (e) { fail(id, `excepción: ${e && e.message ? e.message : e}`); }
}

/* ───────── A. Bloqueo anónimo de datos de pago ───────── */
async function checkAnonLock() {
  const id = 'A1 anon-lock';
  if (!SB_URL || !SB_KEY) return skip(id, 'faltan NEXT_PUBLIC_SUPABASE_URL / ANON_KEY');
  const tables = ['listings', 'listing_investment', 'listing_analysis', 'listing_enrichment', 'feed_showcase', 'feed_showcase_meta'];
  const leaks = [];
  for (const t of tables) {
    const r = await fetch(`${SB_URL}/rest/v1/${t}?select=*&limit=1`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } });
    const body = await r.json().catch(() => null);
    if (r.ok && Array.isArray(body) && body.length > 0) leaks.push(t);
  }
  leaks.length ? fail(id, `anon lee filas de: ${leaks.join(', ')}`) : pass(id, `anon sin acceso a ${tables.length} tablas premium`);
}

/* ───────── Feed (estado compartido) ───────── */
const feed = { items: [], total: null, plan: null, msList: [], map: new Map() };

async function loadFeed() {
  let cur = null;
  for (let p = 0; p < 12; p++) {
    const r = await get(`/api/opportunities?limit=100${cur ? '&cursor=' + encodeURIComponent(cur) : ''}`, { cookie: true });
    feed.msList.push(r.ms);
    const j = r.json();
    if (r.status !== 200 || !j) throw new Error(`/api/opportunities → ${r.status}`);
    feed.plan = j.plan; feed.total = j.totalQualified;
    for (const it of j.items || []) feed.items.push(it);
    cur = j.hasMore ? j.nextCursor : null;
    if (!cur) break;
  }
  for (const it of feed.items) feed.map.set(it.id, it);
}

async function checkFeed() {
  if (!COOKIE) return skip('B feed', 'falta PLUS_COOKIE');
  await loadFeed();
  const items = [...feed.map.values()];
  const dupes = feed.items.length - items.length;
  feed.plan === 'plus' ? pass('B1 plan', 'plan: plus') : fail('B1 plan', `plan=${feed.plan} (la sesión no es Plus o la caché sirvió la respuesta free)`);
  const qualified = feed.total ?? items.length;
  qualified >= FEED_MIN
    ? pass('B2 tamaño', `${items.length} inmuebles únicos (total API ${feed.total})`)
    : fail('B2 tamaño', `verificados ${qualified} < FEED_MIN ${FEED_MIN} (items únicos ${items.length})`);
  dupes === 0 ? pass('B3 duplicados', '0 duplicados por id') : fail('B3 duplicados', `${dupes} duplicados`);
  if (feed.total !== null && feed.total !== items.length) warn('B3b total', `totalQualified=${feed.total} ≠ items únicos=${items.length}`);

  const req = ['price', 'sqm', 'roi', 'rentEst', 'discountPct', 'valuationMid', 'score', 'sourcePortal'];
  const nulls = items.filter((i) => req.some((k) => num(i[k]) === null && typeof i[k] !== 'string') || !(i.thumbnailUrl || i.thumbnail_url));
  nulls.length === 0 ? pass('B4 sin nulos', 'ningún campo clave nulo/0 ni sin foto') : fail('B4 sin nulos', `${nulls.length} con campos nulos o sin foto (ej. ${nulls[0].id})`);
  const zeros = items.filter((i) => !(i.price > 0) || !(i.sqm > 0) || !(i.roi > 0) || !(i.rentEst > 0));
  zeros.length === 0 ? pass('B4b sin ceros', 'precio, m², ROI y renta > 0') : fail('B4b sin ceros', `${zeros.length} con valores 0`);

  const over = items.filter((i) => i.roi > ROI_CAP + 0.001);
  over.length === 0 ? pass('B5 tope ROI', `ROI máx ${Math.max(...items.map((i) => i.roi)).toFixed(2)} ≤ ${ROI_CAP}`) : fail('B5 tope ROI', `${over.length} por encima de ${ROI_CAP}`);
  const clamp = items.filter((i) => i.roi >= ROI_CAP - 0.02 && i.roi <= ROI_CAP + 0.02);
  clamp.length <= 2 ? pass('B5b sin recorte', `${clamp.length} cerca del tope (normal)`) : fail('B5b sin recorte', `${clamp.length} con ROI ≈ ${ROI_CAP}: parece recortado, no calculado`);

  const low = items.filter((i) => i.discountPct < DISC_MIN);
  low.length === 0 ? pass('B6 descuento mínimo', `0 con descuento < ${DISC_MIN} %`) : fail('B6 descuento mínimo', `${low.length} con descuento < ${DISC_MIN} %`);

  const gaps = items.filter((i) => num(i.valuationMid) !== null && Math.abs(((i.valuationMid - i.price) / i.valuationMid) * 100 - i.discountPct) > 0.3);
  gaps.length === 0 ? pass('B7 descuento coherente', 'descuento = (valoración − precio)/valoración en todos') : fail('B7 descuento coherente', `${gaps.length} con descuento distinto del implícito por su valoración`);

  const byPortal = items.reduce((a, i) => ((a[i.sourcePortal] = (a[i.sourcePortal] || 0) + 1), a), {});
  const top = Math.max(...Object.values(byPortal));
  const topPct = pct(top, items.length);
  if (items.length >= FEED_MIN && topPct > FEED_PORTAL_MAX_PCT) {
    fail('B8 diversidad portales', `${topPct} % de un solo portal (máx ${FEED_PORTAL_MAX_PCT} % con ≥${FEED_MIN} verificados) ${JSON.stringify(byPortal)}`);
  } else if (topPct > 80) {
    warn('B8 diversidad portales', `${topPct} % de un solo portal ${JSON.stringify(byPortal)}`);
  } else {
    pass('B8 diversidad portales', JSON.stringify(byPortal));
  }
  const sc = new Set(items.map((i) => i.score)).size;
  sc >= 12 ? pass('B9 scores distintos', `${sc} valores distintos`) : warn('B9 scores distintos', `solo ${sc} valores distintos`);
  const sorted = [...feed.msList].sort((a, b) => a - b);
  const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
  p95 <= 1500 ? pass('B10 latencia feed', `p95 ${p95} ms`) : warn('B10 latencia feed', `p95 ${p95} ms (> 1500)`);
}

/* ───────── C. Paridad tarjeta ↔ ficha ↔ columnas legacy ───────── */
async function checkParity() {
  if (!COOKIE || feed.map.size === 0) return skip('C parity', 'sin feed/sesión');
  const ids = [...feed.map.keys()];
  const step = Math.max(1, Math.floor(ids.length / 30));
  const sample = ids.filter((_, i) => i % step === 0).slice(0, 30);
  const bad = { status: [], disc: [], score: [], mid: [], roi: [], legacy: [] };
  for (const id of sample) {
    const r = await get(`/api/listings/${id}`, { cookie: true });
    if (r.status !== 200) { bad.status.push(id); continue; }
    const j = r.json() || {}; const pv = j.publicView || {}; const f = feed.map.get(id);
    if (!near(f.discountPct, pv.discountPct, 0.15)) bad.disc.push(`${id.slice(0, 8)}:${f.discountPct}/${pv.discountPct}`);
    if (f.score !== pv.score) bad.score.push(`${id.slice(0, 8)}:${f.score}/${pv.score}`);
    if (f.valuationMid !== pv.valuationMid) bad.mid.push(id.slice(0, 8));
    if (!near(f.roi, pv.roi, 0.1)) bad.roi.push(id.slice(0, 8));
    if (j.opportunity_score !== pv.score || !near(j.opportunity_discount_pct, pv.discountPct, 0.15) || j.opportunity_valuation_mid !== pv.valuationMid) bad.legacy.push(id.slice(0, 8));
  }
  const n = sample.length;
  bad.status.length ? fail('C1 fichas', `${bad.status.length}/${n} fichas no dan 200`) : pass('C1 fichas', `${n}/${n} fichas 200`);
  bad.disc.length ? fail('C2 descuento tarjeta=ficha', `${bad.disc.length}/${n} difieren (ej. ${bad.disc.slice(0, 3).join(', ')})`) : pass('C2 descuento tarjeta=ficha', `${n}/${n}`);
  bad.score.length ? fail('C3 score tarjeta=ficha', `${bad.score.length}/${n} difieren (ej. ${bad.score.slice(0, 3).join(', ')})`) : pass('C3 score tarjeta=ficha', `${n}/${n}`);
  bad.mid.length ? fail('C4 valoración tarjeta=ficha', `${bad.mid.length}/${n} difieren`) : pass('C4 valoración tarjeta=ficha', `${n}/${n}`);
  bad.roi.length ? fail('C5 ROI tarjeta=ficha', `${bad.roi.length}/${n} difieren`) : pass('C5 ROI tarjeta=ficha', `${n}/${n}`);
  bad.legacy.length ? fail('C6 legacy apagado', `${bad.legacy.length}/${n} fichas con columnas opportunity_* distintas de publicView (sigue escribiendo el productor antiguo)`) : pass('C6 legacy apagado', `${n}/${n} coherentes`);
}

/* ───────── D. Hero y Chollos solo verificados ───────── */
async function checkHeroChollos() {
  const hero = await get('/api/public/hero-deals');
  const hj = hero.json(); const hi = (hj && hj.items) || [];
  const cc = hero.header('cache-control') || '';
  /s-maxage/.test(cc) ? pass('D1 hero caché', cc) : warn('D1 hero caché', `sin s-maxage: ${cc}`);
  if (hero.status !== 200 || hi.length === 0) return fail('D2 hero', `status ${hero.status}, ${hi.length} items`);
  if (!COOKIE || feed.map.size === 0) return skip('D2 hero verificado', 'sin sesión Plus (no se puede cruzar con el feed)');
  const out = []; const lowConf = []; const unver = []; const clamp = [];
  for (const d of hi) {
    if (!feed.map.has(d.id)) out.push(d.id.slice(0, 8));
    const r = await get(`/api/listings/${d.id}`, { cookie: true });
    const j = r.json() || {}; const pv = j.publicView || {};
    if (pv.discountVerified !== true) unver.push(d.id.slice(0, 8));
    if (j.investment && j.investment.rent_confidence === 'low') lowConf.push(d.id.slice(0, 8));
    const roi = j.investment && j.investment.roi_gross;
    if (num(roi) !== null && roi >= ROI_CAP - 0.02 && roi <= ROI_CAP + 0.02) clamp.push(d.id.slice(0, 8));
    if (num(d.discountPct) !== null && !near(d.discountPct, pv.discountPct, 0.15)) unver.push(`${d.id.slice(0, 8)}:disc ${d.discountPct}/${pv.discountPct}`);
  }
  out.length ? fail('D2 hero en feed', `${out.length}/${hi.length} no están en el feed verificado`) : pass('D2 hero en feed', `${hi.length}/${hi.length} en el feed`);
  unver.length ? fail('D3 hero verificado/coherente', `${unver.length} no verificados o con descuento distinto a su ficha`) : pass('D3 hero verificado/coherente', 'todos verificados y coherentes con su ficha');
  lowConf.length ? fail('D4 hero renta fiable', `${lowConf.length} con confianza de renta baja`) : pass('D4 hero renta fiable', 'ninguno con confianza baja');
  clamp.length ? fail('D5 hero sin recorte', `${clamp.length} con ROI ≈ ${ROI_CAP}`) : pass('D5 hero sin recorte', 'sin ROI recortado');

  const ch = await get('/api/chollos', { cookie: true });
  const cj = ch.json();
  const ci = Array.isArray(cj?.items) ? cj.items : Array.isArray(cj) ? cj : [];
  const notIn = ci.filter((c) => !feed.map.has(c.id));
  ci.length === 0 ? warn('D6 chollos', 'sin items') : notIn.length ? fail('D6 chollos en feed', `${notIn.length}/${ci.length} fuera del feed verificado`) : pass('D6 chollos en feed', `${ci.length}/${ci.length}`);
  if (ci.length < CHOLLOS_MIN) fail('D7 chollos volumen', `solo ${ci.length} chollos (mínimo ${CHOLLOS_MIN})`);
  else pass('D7 chollos volumen', `${ci.length} chollos`);
}

/* ───────── E. Filtros de servidor y contadores ───────── */
async function checkFilters() {
  if (!COOKIE) return skip('E filtros', 'falta PLUS_COOKIE');
  const r = await get('/api/opportunities?limit=100&roi=6', { cookie: true });
  const j = r.json() || {}; const it = j.items || [];
  const bad = it.filter((i) => i.roi < 6);
  if (it.length === 0) fail('E1 filtro ROI', 'roi=6 devuelve 0 (¿rompe el filtro?)');
  else bad.length ? fail('E1 filtro ROI', `${bad.length}/${it.length} con ROI < 6 con roi=6`) : pass('E1 filtro ROI', `${it.length} items, todos ≥ 6`);
  if (!j.hasMore && j.totalQualified !== it.length) fail('E2 total filtrado', `totalQualified=${j.totalQualified} ≠ items=${it.length}`);
  else pass('E2 total filtrado', `total ${j.totalQualified}`);
  const z = await get('/api/opportunities?limit=100&roi=99', { cookie: true });
  const zj = z.json() || {};
  (zj.items || []).length === 0 ? pass('E3 filtro imposible', 'roi=99 → 0 items') : fail('E3 filtro imposible', `roi=99 devuelve ${(zj.items || []).length} items`);
  const c = await get('/api/opportunities/count', { cookie: true });
  const cj = c.json() || {};
  if (feed.total !== null && cj.opportunitiesQualified !== feed.total) fail('E4 contador', `count.opportunitiesQualified=${cj.opportunitiesQualified} ≠ feed.total=${feed.total}`);
  else pass('E4 contador', `count=${cj.opportunitiesQualified}`);
}

/* ───────── F. Mapa / zonas ───────── */
const CITIES = {
  Madrid: [-3.80, 40.35, -3.58, 40.50], Barcelona: [2.07, 41.33, 2.23, 41.45], Valencia: [-0.43, 39.42, -0.31, 39.52],
  Sevilla: [-6.03, 37.33, -5.93, 37.43], Zaragoza: [-0.95, 41.62, -0.83, 41.70], Malaga: [-4.48, 36.68, -4.38, 36.76],
  Bilbao: [-2.99, 43.24, -2.90, 43.30], Alicante: [-0.53, 38.32, -0.44, 38.38],
};
async function checkMap() {
  const empty = []; const over = []; const norent = []; const slowCold = []; const slowWarm = []; const times = [];
  for (const [c, b] of Object.entries(CITIES)) {
    const q = `/api/map/listings?minLng=${b[0]}&minLat=${b[1]}&maxLng=${b[2]}&maxLat=${b[3]}`;
    const r1 = await get(q, { cookie: true }); const r2 = await get(q, { cookie: true });
    const j = r1.json() || {}; const pins = (j.features || []).map((f) => f.properties || f);
    times.push(`${c} ${r1.ms}/${r2.ms}ms n=${pins.length}`);
    if (r1.status !== 200 || pins.length === 0) empty.push(c);
    if (pins.some((p) => p.roi > ROI_CAP + 0.001)) over.push(c);
    if (pins.some((p) => p.roi != null && p.rentEst == null)) norent.push(c);
    if (r1.ms > MAP_COLD_FAIL_MS) slowCold.push(c);
    if (r2.ms > 800) slowWarm.push(c);
  }
  empty.length ? fail('F1 mapa con pines', `sin pines: ${empty.join(', ')}`) : pass('F1 mapa con pines', '8/8 ciudades con pines');
  over.length ? fail('F2 mapa tope ROI', `pines > ${ROI_CAP} en ${over.join(', ')}`) : pass('F2 mapa tope ROI', 'ningún pin sobre el tope');
  norent.length ? fail('F3 mapa renta', `pines con ROI sin renta en ${norent.join(', ')}`) : pass('F3 mapa renta', 'todos los pines con ROI tienen renta');
  slowCold.length ? fail('F4 mapa frío', `> ${MAP_COLD_FAIL_MS} ms en ${slowCold.join(', ')}`) : pass('F4 mapa frío', 'primera petición dentro de límite');
  slowWarm.length ? warn('F5 mapa caché', `segunda petición > 800 ms en ${slowWarm.join(', ')} (¿no hay caché CDN?)`) : pass('F5 mapa caché', 'segunda petición < 800 ms');
  console.log('   ' + times.join(' | '));
}

/* ───────── G. Scan ───────── */
async function checkScans() {
  if (!COOKIE) return skip('G scans', 'falta PLUS_COOKIE');
  const r = await get('/api/scans', { cookie: true });
  const items = (r.json() || {}).items || [];
  if (!items.length) return warn('G scans', 'la cuenta no tiene scans para auditar');
  const now = Date.now();
  const age = (s) => { const d = Date.parse(s.created_at || s.started_at || ''); return Number.isNaN(d) ? null : (now - d) / 60000; };
  const pending = items.filter((s) => s.status === 'pending' || s.status === 'running');
  const stuck = pending.filter((s) => { const a = age(s); return a !== null && a > 10; });
  const undated = pending.filter((s) => age(s) === null);
  stuck.length ? fail('G1 scans colgados', `${stuck.length} pending/running > 10 min`) : undated.length ? fail('G1 scans colgados', `${undated.length} pending sin fecha: añadir created_at a /api/scans y cerrarlos`) : pass('G1 scans colgados', 'ninguno');
  const failed = items.filter((s) => s.status === 'failed').length;
  failed ? warn('G2 scans fallidos', `${failed} failed en la cuenta`) : pass('G2 scans fallidos', '0');
  const hidden = [];
  for (const s of items.filter((x) => x.status === 'completed').slice(0, 15)) {
    const rr = await get(`/api/scans/${s.id}/results?limit=150&offset=0`, { cookie: true });
    const j = rr.json() || {};
    if ((j.resultTotal || 0) > 0 && (j.results || []).length === 0) hidden.push(`${s.id.slice(0, 8)}:${j.resultTotal}`);
  }
  hidden.length ? fail('G3 scan muestra resultados', `scans con resultTotal>0 y 0 mostrados: ${hidden.join(', ')}`) : pass('G3 scan muestra resultados', 'todos muestran sus resultados');
}

/* ───────── H. SEO programático ───────── */
async function checkSeo() {
  const robots = await get('/robots.txt');
  /sitemap-programmatic/.test(robots.text) ? pass('H1 robots', 'enlaza sitemap-programmatic') : fail('H1 robots', 'robots.txt no enlaza el sitemap programático');
  const idx = await get('/sitemap-programmatic.xml');
  const kids = [...idx.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  const urls = [];
  for (const k of kids) { const c = await get(k); for (const m of c.text.matchAll(/<loc>([^<]+)<\/loc>/g)) urls.push(new URL(m[1]).pathname); }
  urls.length ? pass('H2 sitemap', `${urls.length} URLs programáticas`) : warn('H2 sitemap', '0 URLs programáticas');
  const jargon = /feed_showcase|motor v2|confianza\s?[AB]\b|engine_score/i;
  const linkCache = new Map(); const problems = [];
  for (const u of urls.slice(0, 40)) {
    const r = await get(u);
    if (r.status !== 200) { problems.push(`${u} → ${r.status}`); continue; }
    const robotsMeta = (r.text.match(/<meta[^>]+name=["']robots["'][^>]*>/i) || [''])[0];
    if (/noindex/i.test(robotsMeta)) problems.push(`${u} noindex pero está en sitemap`);
    const ld = [...r.text.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
    const faq = ld.filter((x) => /"@type"\s*:\s*"FAQPage"/.test(x)).length;
    if (faq > 1) problems.push(`${u} FAQPage x${faq}`);
    if (jargon.test(stripHtml(r.text))) problems.push(`${u} jerga interna visible`);
    const hrefs = new Set([...r.text.matchAll(/href=["'](\/[^"'#?]*)/g)].map((m) => m[1]).filter((h) => !/^\/(_next|api|brand|img|marketing)/.test(h)));
    for (const h of hrefs) {
      if (!linkCache.has(h)) { const lr = await get(h, { redirect: 'manual' }); linkCache.set(h, lr.status); }
      if (linkCache.get(h) === 404) problems.push(`${u} enlaza a ${h} (404)`);
    }
  }
  problems.length ? fail('H3 calidad páginas SEO', `${problems.length} problemas: ${[...new Set(problems)].slice(0, 6).join(' · ')}`) : pass('H3 calidad páginas SEO', 'sin 404 internos, un solo FAQPage, sin jerga, indexables');
}

/* ───────── I. Copy de planes e imágenes ───────── */
async function checkCopyImages() {
  if (!process.env.ALLOW_COPY) {
    const forbidden = [/CRM ligero/i, /informe PDF/i, /hist[oó]rico de precios/i];
    const hits = [];
    for (const p of ['/precios', '/', '/faq']) {
      const t = stripHtml((await get(p)).text);
      for (const re of forbidden) if (re.test(t)) hits.push(`${p}: ${re.source}`);
    }
    hits.length ? fail('I1 copy de planes', `promete lo no implementado → ${hits.join(' · ')}`) : pass('I1 copy de planes', 'sin promesas no implementadas');
  } else skip('I1 copy de planes', 'ALLOW_COPY=1');
  const withNextImage = [];
  for (const p of ['/', '/precios', '/blog', '/oportunidades/madrid/madrid']) {
    const r = await get(p); if (/\/_next\/image/.test(r.text)) withNextImage.push(p);
  }
  withNextImage.length ? fail('I2 imágenes Vercel', `/_next/image sigue en: ${withNextImage.join(', ')} (cuota Hobby agotada)`) : pass('I2 imágenes Vercel', 'sin /_next/image en páginas públicas');
}

/* ───────── J. Seguridad de superficie ───────── */
async function checkSecurity() {
  const bad = [];
  for (const u of ['https://example.com/x.jpg', 'http://169.254.169.254/latest/meta-data/', 'https://zz-prueba-allowlist.cloudfront.net/x.jpg', 'https://zz-prueba-allowlist.azureedge.net/x.jpg']) {
    const r = await get(`/api/image-proxy?u=${encodeURIComponent(u)}`, { timeout: 20000 });
    if (![400, 403].includes(r.status)) bad.push(`${u.slice(0, 45)} → ${r.status}`);
  }
  bad.length ? fail('J1 image-proxy allowlist', bad.join(' · ')) : pass('J1 image-proxy allowlist', 'hosts ajenos y comodines cloudfront/azureedge rechazados (400/403)');
  const anonFeed = await get('/api/opportunities?limit=1');
  [401, 403].includes(anonFeed.status) ? pass('J2 API sin sesión', `feed anónimo → ${anonFeed.status}`) : fail('J2 API sin sesión', `feed anónimo devuelve ${anonFeed.status}`);
  if (COOKIE) {
    const f = await get('/api/opportunities?limit=1', { cookie: true });
    /private/.test(f.header('cache-control') || '') ? pass('J3 caché feed Plus', f.header('cache-control')) : fail('J3 caché feed Plus', `feed Plus sin private: ${f.header('cache-control')}`);
  }
}

const steps = [
  ['A', checkAnonLock], ['B', checkFeed], ['C', checkParity], ['D', checkHeroChollos], ['E', checkFilters],
  ['F', checkMap], ['G', checkScans], ['H', checkSeo], ['I', checkCopyImages], ['J', checkSecurity],
];
console.log(`\nPuerta de calidad → ${SITE}  (${new Date().toISOString()})  sesión Plus: ${COOKIE ? 'sí' : 'NO'}\n`);
for (const [id, fn] of steps) await safe(id, fn);

const count = (s) => results.filter((r) => r.status === s).length;
console.log(`\n══ RESUMEN: ${count('PASS')} PASS · ${count('WARN')} WARN · ${count('FAIL')} FAIL · ${count('SKIP')} SKIP ══`);
for (const r of results.filter((x) => x.status === 'FAIL')) console.log(`   ❌ [${r.id}] ${r.msg}`);
try { writeFileSync(new URL('./.verify-prod-gate.last.json', import.meta.url), JSON.stringify({ at: new Date().toISOString(), site: SITE, results }, null, 2)); } catch {}
process.exit(count('FAIL') > 0 ? 1 : 0);