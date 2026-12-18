/**
 * Gate de cierre beta cerrada (Prompt 23). Comprueba PRODUCCIÓN en vivo y sale con
 * exit 1 si algún check falla. Crea un usuario de prueba temporal (se borra al final),
 * obtiene sesión Supabase y consulta los endpoints con cookie — todo con fetch nativo.
 *
 * Uso:
 *   node --env-file=.env.local scripts/qa-beta-gate.mjs https://radarinversion.com
 *   node --env-file=.env.local scripts/qa-beta-gate.mjs https://radarinversion.com --json
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
function loadEnvFile(path, into) {
  try {
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      const t = line.trim();
      if (!t || t.startsWith("#")) continue;
      const i = t.indexOf("=");
      if (i <= 0) continue;
      const k = t.slice(0, i).trim();
      let v = t.slice(i + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      if (!process.env[k] && !into[k]) into[k] = v;
    }
  } catch {
    /* optional */
  }
}
const env = {};
loadEnvFile(join(root, ".env.local"), env);
loadEnvFile(join(root, "apps/web/.env.local"), env);
for (const k of Object.keys(env)) if (!process.env[k]) process.env[k] = env[k];

const BASE = (process.argv.find((a) => a.startsWith("http")) ?? "https://radarinversion.com").replace(/\/$/, "");
const JSON_OUT = process.argv.includes("--json");

const results = [];
let failed = 0;
function check(name, ok, detail = "") {
  const pass = Boolean(ok);
  if (!pass) failed++;
  results.push({ ok: pass, name, detail });
  if (!JSON_OUT) console.log(`${pass ? "[OK]" : "[FAIL]"} ${name}${detail ? " — " + detail : ""}`);
}

async function timedFetch(url, opts = {}, timeoutMs = 20_000) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), timeoutMs);
  const t0 = performance.now();
  try {
    const res = await fetch(url, { ...opts, signal: ac.signal });
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      /* html */
    }
    return { res, text, json, ms: performance.now() - t0, error: null };
  } catch (e) {
    return { res: null, text: "", json: null, ms: performance.now() - t0, error: e };
  } finally {
    clearTimeout(t);
  }
}
const clean = (s) => String(s ?? "");
const isoAgeHours = (iso) => (iso ? (Date.now() - new Date(iso).getTime()) / 3600000 : Infinity);

let admin = null;
let authCookie = "";
let testUserId = null;
try {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY en .env.local");
  }
  admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const email = `beta-gate-${Date.now()}@radarinversion.com`;
  const password = `Gate!${Date.now().toString(36)}9Aa`;
  const { data: created, error: ce } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (ce || !created?.user) throw new Error(`createUser: ${ce?.message ?? "sin usuario"}`);
  testUserId = created.user.id;
  // Plan Plus temporal para recorrer el feed completo (Free recorta el escaparate a 48).
  // La fila subscriptions se crea al registrar el usuario (plan free); la actualizamos.
  const upd = await admin
    .from("subscriptions")
    .update({ plan: "plus", status: "active" })
    .eq("user_id", testUserId);
  if (upd.error) {
    await admin.from("subscriptions").insert({ user_id: testUserId, plan: "plus", status: "active" });
  }
  const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: si, error: se } = await anon.auth.signInWithPassword({ email, password });
  if (se || !si?.session) throw new Error(`signIn: ${se?.message ?? "sin sesión"}`);
  const session = si.session;
  const ref = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname.split(".")[0];
  authCookie = `sb-${ref}-auth-token=base64-${Buffer.from(JSON.stringify(session), "utf8").toString("base64url")}`;
  check("sesión de prueba creada (Supabase login)", true, `user=${testUserId.slice(0, 8)}...`);
} catch (e) {
  check("sesión de prueba creada (Supabase login)", false, e.message);
}

const authed = { cookie: authCookie };
let totalQualified = null;

try {
  // ── 1. /api/health?lite=1 (warm-up + medición en caliente) ───────────────────
  {
    await timedFetch(`${BASE}/api/health?lite=1`, {}, 15_000); // warm-up cold start
    const h = await timedFetch(`${BASE}/api/health?lite=1`);
    const j = h.json ?? {};
    check("health HTTP 200", h.res?.status === 200, `status=${h.res?.status ?? "ERR"} ${h.error?.message ?? ""}`);
    check("health ok + db + spatialRpcReady", j.ok === true && j.db === true && j.spatialRpcReady === true,
      `ok=${j.ok} db=${j.db} spatialRpcReady=${j.spatialRpcReady}`);
    const lr = j.lastScrapeRun ?? null;
    const age = lr?.started_at ? isoAgeHours(lr.started_at) : lr?.at ? isoAgeHours(lr.at) : Infinity;
    check("health lastScrapeRun con fecha < 48 h", Boolean(lr) && age < 48,
      lr ? `started_at=${lr.started_at} portal=${lr.portal ?? lr.source ?? "?"} status=${lr.status ?? "?"} (${age.toFixed(1)} h)` : "null");
    check("health tiempo < 2 s", h.ms < 2000, `${h.ms.toFixed(0)} ms`);
  }

  // ── 2. /api/opportunities (todas las páginas con nextCursor) ────────────────
  const feedItems = [];
  {
    // Warm-up: calienta la función/cache (1ª llamada tras deploy es más lenta).
    await timedFetch(`${BASE}/api/opportunities?limit=1`, { headers: authed }, 25_000);
    const start = Date.now();
    let cursor = null;
    let pages = 0;
    const seen = new Set();
    let dupIds = 0;
    let slowPage = null;
    do {
      const url = `${BASE}/api/opportunities?limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`;
      const r = await timedFetch(url, { headers: authed }, 25_000);
      pages++;
      // diagnostico de latencia: pagina 1 en caliente ya debe ser < 2 s.
      if (r.res?.status !== 200 || !r.json) {
        check(`opportunities page ${pages} HTTP 200`, false, `status=${r.res?.status ?? "ERR"} ${r.error?.message ?? ""}`);
        break;
      }
      if (r.ms >= 2000 && slowPage == null) slowPage = { page: pages, ms: r.ms };
      const j = r.json;
      if (totalQualified == null) totalQualified = j.totalQualified ?? j.scanned ?? null;
      for (const it of j.items ?? []) {
        if (seen.has(it.id)) dupIds++;
        seen.add(it.id);
        feedItems.push(it);
      }
      cursor = j.nextCursor ?? null;
      if (!cursor) break;
    } while (pages < 50);
    check("opportunities recorre todas las páginas (nextCursor)", pages >= 1 && cursor == null, `pages=${pages} items=${feedItems.length} (${Date.now() - start} ms)`);
    check("opportunities página < 2 s", slowPage == null, slowPage ? `page ${slowPage.page}: ${slowPage.ms.toFixed(0)} ms` : "ok");
    check("opportunities n == totalQualified", totalQualified != null && feedItems.length === totalQualified,
      `n=${feedItems.length} totalQualified=${totalQualified}`);
    check("opportunities 0 ids duplicados", dupIds === 0, `duplicados=${dupIds}`);

    const noNull = (k) => feedItems.every((it) => it[k] != null && Number.isFinite(Number(it[k])));
    const notVerified = feedItems.filter((it) => it.discountVerified !== true).length;
    check("opportunities 100 % discountVerified", feedItems.length > 0 && notVerified === 0, `no verificados=${notVerified}`);
    const badThumb = feedItems.filter((it) => {
      const u = clean(it.thumbnailUrl ?? it.thumbnail_url);
      return !u || u.includes("/img/interior-");
    }).length;
    check("opportunities 100 % thumbnail real (no /img/interior-*)", badThumb === 0, `malos=${badThumb}`);
    const nulls = ["roi", "rentEst", "valuationMid", "discountPct", "score"].filter((k) => !noNull(k));
    check("opportunities 0 nulos en roi/rentEst/valuationMid/discountPct/score", nulls.length === 0, nulls.length ? `nulos en ${nulls.join(",")}` : "ok");
    const roi780 = feedItems.filter((it) => Math.abs(Number(it.roi) - 7.8) < 0.001).length;
    check("opportunities 0 ROI exactamente 7,8", roi780 === 0, `n=${roi780}`);

    // ── 3. Top 100: ≤20 % por ciudad y orden de la regla v12 ───────────────────
    const top100 = feedItems.slice(0, 100);
    const cityCount = new Map();
    for (const it of top100) {
      const c = clean(it.city).toLowerCase().trim() || "(sin ciudad)";
      cityCount.set(c, (cityCount.get(c) ?? 0) + 1);
    }
    const topCity = [...cityCount.entries()].sort((a, b) => b[1] - a[1])[0];
    check("top 100 ≤ 20 % misma ciudad", top100.length === 100 && (topCity?.[1] ?? 0) <= 20,
      `max=${topCity?.[0]}:${topCity?.[1]}/${top100.length}`);
    const cmp = (a, b) => {
      if (Boolean(a.discountVerified) !== Boolean(b.discountVerified)) return Number(Boolean(b.discountVerified)) - Number(Boolean(a.discountVerified));
      const sa = Number(a.score ?? -Infinity), sb = Number(b.score ?? -Infinity);
      if (sa !== sb) return sb - sa;
      const ra = Number(a.roi ?? -Infinity), rb = Number(b.roi ?? -Infinity);
      if (ra !== rb) return rb - ra;
      const da = Number(a.discountPct ?? -Infinity), db = Number(b.discountPct ?? -Infinity);
      if (da !== db) return db - da;
      const pa = Number(a.sqm) > 0 ? Number(a.price) / Number(a.sqm) : Infinity;
      const pb = Number(b.sqm) > 0 ? Number(b.price) / Number(b.sqm) : Infinity;
      if (pa !== pb) return pa - pb;
      return clean(b.id).localeCompare(clean(a.id));
    };
    let orderViol = 0;
    for (let i = 1; i < top100.length; i++) if (cmp(top100[i - 1], top100[i]) > 0) orderViol++;
    check("top 100 ordenado según regla (verif, score, ROI, descuento, EUR/m2, id)", orderViol === 0, `violaciones=${orderViol}`);
    // Orden secundario visible en cada tramo de score > 12: el tramo no puede ser un bloque
    // plano (todos con mismo ROI/descuento/€m²); debe desempatar por ROI/descuento/€m².
    let flatRunViol = 0;
    for (let i = 0; i < top100.length; ) {
      let j = i + 1;
      while (j < top100.length && Number(top100[j].score) === Number(top100[i].score)) j++;
      if (j - i > 12) {
        const rois = new Set(top100.slice(i, j).map((x) => Number(x.roi).toFixed(2))).size;
        const sigs = new Set(top100.slice(i, j).map((x) => `${Number(x.roi).toFixed(2)}|${x.discountPct}|${Number(x.sqm) > 0 ? Math.round(Number(x.price) / Number(x.sqm)) : ""}`)).size;
        if (rois < 2 || sigs < 2) flatRunViol = Math.max(flatRunViol, j - i);
      }
      i = j;
    }
    check("top 100: tramos >12 con mismo score tienen orden secundario visible", flatRunViol === 0 && top100.length === 100, `tramo plano=${flatRunViol}`);
    const scoreSet = new Set(top100.map((x) => x.score)).size;
    const roiSet = new Set(top100.map((x) => Number(x.roi).toFixed(2))).size;
    check("top 100 diversidad (scores vs ROIs distintos)", scoreSet >= 2 && roiSet > scoreSet, `scores=${scoreSet} rois=${roiSet}`);
  }

  // ── 4. Paridad 50 ids del feed vs /api/listings/:id ──────────────────────────
  {
    const picks = [];
    if (feedItems.length) {
      const step = Math.max(1, Math.floor(feedItems.length / 50));
      for (let i = 0; i < feedItems.length && picks.length < 50; i += step) picks.push(feedItems[i]);
      for (let i = 0; picks.length < 50 && i < feedItems.length; i++) if (!picks.includes(feedItems[i])) picks.push(feedItems[i]);
    }
    let mismatch = 0;
    let checked = 0;
    let firstBad = "";
    await Promise.all(
      picks.slice(0, 50).map(async (it) => {
        let r = await timedFetch(`${BASE}/api/listings/${it.id}`, { headers: authed }, 20_000);
        if (!r.json?.publicView && r.res?.status !== 200) {
          r = await timedFetch(`${BASE}/api/listings/${it.id}`, { headers: authed }, 20_000);
        }
        const pv = r.json?.publicView ?? null;
        if (!pv) {
          mismatch++;
          if (!firstBad) firstBad = `sin publicView ${it.id.slice(0, 8)} status=${r.res?.status ?? "ERR"}`;
          return;
        }
        checked++;
        const same = (a, b, tol = 0.001) => (a == null && b == null) || Math.abs(Number(a) - Number(b)) <= tol;
        const okScore = same(pv.score, it.score);
        const okDisc = same(pv.discountPct, it.discountPct);
        const okRoi = same(pv.roi ?? pv.roiGross, it.roi, 0.06);
        const okRent = same(pv.rentEst ?? pv.rentEstMonthly, it.rentEst);
        if (!(okScore && okDisc && okRoi && okRent)) {
          mismatch++;
          if (!firstBad) firstBad = `id=${it.id.slice(0, 8)} feed(${it.score},${it.discountPct},${it.roi},${it.rentEst}) vs ficha(${pv.score},${pv.discountPct},${pv.roi ?? pv.roiGross},${pv.rentEst ?? pv.rentEstMonthly})`;
        }
      })
    );
    check("paridad 50 ids feed vs /api/listings/:id (score, descuento, ROI +-0,06, renta)", mismatch === 0 && checked === Math.min(50, picks.length),
      mismatch === 0 ? `${checked}/50 idénticos` : `${mismatch} discrepancias: ${firstBad}`);
  }

  // ── 5. Contador Inicio == totalQualified ────────────────────────────────────
  {
    let c = await timedFetch(`${BASE}/api/opportunities/count`, { headers: authed }, 20_000);
    if (c.json?.listableVisible == null) c = await timedFetch(`${BASE}/api/opportunities/count`, { headers: authed }, 20_000);
    const visible = c.json?.listableVisible ?? null;
    check("contador Inicio listableVisible == totalQualified", visible != null && visible === totalQualified,
      `listableVisible=${visible} totalQualified=${totalQualified}`);
  }

  // ── 6. /api/chollos: score ≥ 60, 0 duplicados ──────────────────────────────
  {
    const ch = await timedFetch(`${BASE}/api/chollos?limit=100`, { headers: authed }, 20_000);
    const items = ch.json?.items ?? [];
    const low = items.filter((x) => x.score == null || Number(x.score) < 60).length;
    check("chollos HTTP 200", ch.res?.status === 200, `status=${ch.res?.status}`);
    check("chollos todos score ≥ 60", items.length > 0 && low === 0, `items=${items.length} con score<60=${low}`);
    const sig = new Set();
    let dup = 0;
    for (const x of items) {
      const c = clean(x.city).toLowerCase();
      const p = Math.round(Number(x.price));
      const s = Math.round(Number(x.sqm ?? 0));
      const s1 = `${c}|${p}|${s}|${x.bedrooms ?? -1}`;
      const s2 = `${c}|${p}|${s}`;
      if (sig.has("s1:" + s1) || sig.has("s2:" + s2)) dup++;
      sig.add("s1:" + s1);
      sig.add("s2:" + s2);
    }
    const ids = new Set(items.map((x) => x.id));
    check("chollos 0 duplicados (id y firma ciudad+precio+m2)", dup === 0 && ids.size === items.length, `duplicados=${dup} ids_unicos=${ids.size}/${items.length}`);
  }

  // ── 7. /api/map/listings Madrid, Barcelona, Valencia, Sevilla ───────────────
  {
    const bboxes = {
      Madrid: { minLng: -3.85, minLat: 40.3, maxLng: -3.5, maxLat: 40.52 },
      Barcelona: { minLng: 2.05, minLat: 41.3, maxLng: 2.3, maxLat: 41.5 },
      Valencia: { minLng: -0.45, minLat: 39.4, maxLng: -0.28, maxLat: 39.52 },
      Sevilla: { minLng: -6.05, minLat: 37.32, maxLng: -5.9, maxLat: 37.45 },
    };
    for (const [city, b] of Object.entries(bboxes)) {
      const qs = new URLSearchParams({ ...Object.fromEntries(Object.entries(b).map(([k, v]) => [k, String(v)])), zoom: "11" });
      // Warm-up (cache SERPAVI/bbox) y medición en caliente.
      await timedFetch(`${BASE}/api/map/listings?${qs}`, { headers: authed }, 25_000);
      const m = await timedFetch(`${BASE}/api/map/listings?${qs}`, { headers: authed }, 12_000);
      const feats = m.json?.features ?? [];
      const ok200 = m.res?.status === 200 && !m.json?.degraded;
      const noRoi = feats.filter((f) => f.roi == null || !Number.isFinite(Number(f.roi)) || Number(f.roi) <= 0).length;
      check(`map ${city}: 200, no degradado, >=1 punto, 0 sin ROI, <6 s`, ok200 && feats.length >= 1 && noRoi === 0 && m.ms < 6000,
        `status=${m.res?.status ?? "ERR"} degraded=${Boolean(m.json?.degraded)} puntos=${feats.length} sinROI=${noRoi} ${m.ms.toFixed(0)} ms`);
    }
  }

  // ── 8. /precios: CTAs de suscripción cuando Stripe está activo ─────────────────
  {
    const pr = await timedFetch(`${BASE}/precios`, {}, 15_000);
    const html = pr.text;
    const hasSubscribeCta = /Suscribirse/i.test(html) && /\/app\/premium\?plan=(starter|plus)/i.test(html);
    const hasProximamente = /pr[oó]ximamente/i.test(html);
    const stripeLive =
      Boolean(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim()) || hasSubscribeCta;
    if (stripeLive) {
      check(
        "/precios 200 con CTAs Suscribirse → /app/premium",
        pr.res?.status === 200 && hasSubscribeCta && !hasProximamente,
        `status=${pr.res?.status} subscribe=${hasSubscribeCta} proximamente=${hasProximamente}`
      );
    } else {
      check(
        "/precios 200 sin cobro (sin clave Stripe)",
        pr.res?.status === 200 && !hasSubscribeCta,
        `status=${pr.res?.status} subscribe=${hasSubscribeCta}`
      );
    }
    // Usuario autenticado: checkout API responde (no 503 si Stripe configurado en servidor)
    if (stripeLive && authCookie) {
      const co = await timedFetch(`${BASE}/api/stripe/checkout`, {
        method: "POST",
        headers: { ...authed, "Content-Type": "application/json" },
        body: JSON.stringify({ plan: "starter" }),
      }, 20_000);
      const checkoutOk = co.res?.status === 200 && Boolean(co.json?.url);
      check(
        "stripe checkout API devuelve session.url",
        checkoutOk,
        `status=${co.res?.status} url=${Boolean(co.json?.url)} err=${co.json?.error ?? ""}`
      );
    }
  }

  // ── 9. Calculadora: selector CCAA y Cataluña ≠ Madrid ────────────────────────
  {
    const cal = await timedFetch(`${BASE}/app/calculator`, { headers: authed }, 20_000);
    // React intercala <!-- --> entre nodos de texto; los quitamos para leer las opciones.
    const html = cal.text.replace(/<!-- -->/g, "");
    const hasSelector = /Comunidad aut[oó]noma/i.test(html) && /Catalu[nñ]a/i.test(html) && /Canarias/i.test(html) && /Ceuta/i.test(html);
    const mCat = html.match(/Catalu[nñ]a\s*[—–-]\s*(\d+(?:[.,]\d+)?)\s*%/i);
    const mMad = html.match(/Comunidad de Madrid\s*[—–-]\s*(\d+(?:[.,]\d+)?)\s*%/i);
    const cat = mCat ? Number(mCat[1].replace(",", ".")) : null;
    const mad = mMad ? Number(mMad[1].replace(",", ".")) : null;
    check("calculadora 200 con selector CCAA (17 + Ceuta/Melilla)", cal.res?.status === 200 && hasSelector, `status=${cal.res?.status} selector=${hasSelector}`);
    check("calculadora ITP Cataluña (10 %) != Madrid (6 %)", cat != null && mad != null && cat !== mad && cat === 10 && mad === 6,
      `Cataluña=${cat ?? "?"} % · Madrid=${mad ?? "?"} %`);
  }

  // ── 10. Rutas 200 ─────────────────────────────────────────────────────────────
  {
    const appRoutes = ["/app/inicio", "/app/oportunidades", "/app/chollos", "/app/explorar", "/app/scan/nuevo", "/app/calculator", "/app/guardados", "/app/alertas", "/app/ajustes"];
    const pubRoutes = ["/metodologia", "/precios", "/legal/terminos", "/legal/cookies", "/legal/privacidad", "/legal/aviso-legal"];
    for (const r of appRoutes) {
      const x = await timedFetch(`${BASE}${r}`, { headers: authed, redirect: "manual" }, 20_000);
      check(`ruta ${r} -> 200`, x.res?.status === 200, `status=${x.res?.status ?? "ERR"}`);
    }
    for (const r of pubRoutes) {
      const x = await timedFetch(`${BASE}${r}`, { redirect: "manual" }, 20_000);
      check(`ruta ${r} -> 200`, x.res?.status === 200, `status=${x.res?.status ?? "ERR"}`);
    }
  }
} finally {
  if (admin && testUserId) {
    try {
      await admin.auth.admin.deleteUser(testUserId);
      if (!JSON_OUT) console.log(`usuario de prueba ${testUserId.slice(0, 8)}... eliminado`);
    } catch {
      /* cleanup best-effort */
    }
  }
}

if (JSON_OUT) {
  console.log(JSON.stringify({ base: BASE, failed, passed: results.length - failed, results }, null, 2));
} else {
  console.log(`\n=== GATE ${failed === 0 ? "VERDE" : "ROJO"} — ${results.length - failed} OK, ${failed} fallos · ${BASE} ===`);
}
process.exit(failed === 0 ? 0 : 1);
