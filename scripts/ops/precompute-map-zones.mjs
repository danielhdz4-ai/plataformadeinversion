/**
 * Precálculo de zonas principales del mapa/Scan (Prompt 23 follow-up §3).
 * Llama a /api/map/listings para Madrid, Barcelona, Valencia, Sevilla (y las grandes
 * capitales) con una cuenta temporal y persiste el payload en `map_zone_cache`, de modo
 * que el Scan en frío responda al instante (< 1 s) durante 30 min.
 *
 *   node --env-file=.env.local scripts/ops/precompute-map-zones.mjs [https://radarinversion.com]
 */
import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

loadJobEnv();
const BASE = (process.argv[2] ?? "https://radarinversion.com").replace(/\/$/, "");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const svc = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !anon || !svc) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

/** Zonas principales (bboxes suficientemente amplias para ver la ciudad entera). */
export const PRIMARY_ZONES = {
  Madrid: { minLng: -3.85, minLat: 40.3, maxLng: -3.5, maxLat: 40.52 },
  Barcelona: { minLng: 2.05, minLat: 41.3, maxLng: 2.3, maxLat: 41.5 },
  Valencia: { minLng: -0.45, minLat: 39.4, maxLng: -0.28, maxLat: 39.52 },
  Sevilla: { minLng: -6.05, minLat: 37.32, maxLng: -5.9, maxLat: 37.45 },
  Bilbao: { minLng: -3.0, minLat: 43.22, maxLng: -2.85, maxLat: 43.3 },
  Málaga: { minLng: -4.52, minLat: 36.68, maxLng: -4.36, maxLat: 36.76 },
  Zaragoza: { minLng: -1.0, minLat: 41.6, maxLng: -0.8, maxLat: 41.72 },
  Alicante: { minLng: -0.6, minLat: 38.3, maxLng: -0.42, maxLat: 38.4 },
};
/** Mismo zoom que Scan/Explorar urbano → misma `bbox_key` en `map_zone_cache`. */
const ZOOM = "14";

const admin = createClient(url, svc, { auth: { persistSession: false, autoRefreshToken: false } });
/**
 * Sesión reutilizable (antes se creaba un usuario sintético nuevo cada 20 min → basura en
 * auth.users y cuota Auth). Usa MAP_WARM_EMAIL/PASSWORD si existen; si no, crea UNA cuenta.
 */
const email = process.env.MAP_WARM_EMAIL?.trim() || "map-warm@radarinversion.com";
const password = process.env.MAP_WARM_PASSWORD?.trim() || `Warm!${Date.now().toString(36)}9Aa`;
let testUserId = null;

try {
  const c = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  let { data: s, error: se } = await c.auth.signInWithPassword({ email, password });
  if (se || !s?.session) {
    const { data: created, error: ce } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (ce && !/already/i.test(ce.message ?? "")) {
      console.error("createUser:", ce?.message);
      process.exit(1);
    }
    testUserId = created?.user?.id ?? null;
    ({ data: s, error: se } = await c.auth.signInWithPassword({ email, password }));
  }
  if (se || !s?.session) throw new Error(`signIn: ${se?.message}`);
  const ref = new URL(url).hostname.split(".")[0];
  const cookie = `sb-${ref}-auth-token=base64-${Buffer.from(JSON.stringify(s.session), "utf8").toString("base64url")}`;

  const results = [];
  for (const [city, b] of Object.entries(PRIMARY_ZONES)) {
    const qs = new URLSearchParams({
      minLng: String(b.minLng),
      minLat: String(b.minLat),
      maxLng: String(b.maxLng),
      maxLat: String(b.maxLat),
      zoom: ZOOM,
    });
    const t0 = Date.now();
    const r = await fetch(`${BASE}/api/map/listings?${qs}`, { headers: { cookie } });
    const ms = Date.now() - t0;
    const payload = await r.json().catch(() => null);
    if (r.status !== 200 || !payload || !Array.isArray(payload.features)) {
      results.push({ city, ok: false, status: r.status, ms });
      continue;
    }
    const zoneKey = `${b.minLng.toFixed(3)},${b.minLat.toFixed(3)},${b.maxLng.toFixed(3)},${b.maxLat.toFixed(3)},${ZOOM}`;
    const up = await admin.from("map_zone_cache").upsert(
      {
        bbox_key: zoneKey,
        payload,
        features_count: payload.features.length,
        generated_at: new Date().toISOString(),
      },
      { onConflict: "bbox_key" }
    );
    // 0 features = bbox sin cobertura en este zoom; no es un fallo del job (no romper CI).
    const empty = payload.features.length === 0;
    results.push({
      city,
      ok: !up.error,
      points: payload.features.length,
      ms,
      empty,
      err: up.error?.message,
    });
  }
  console.table(results);
  const failed = results.filter((r) => !r.ok).length;
  if (failed) process.exitCode = 1;
} catch (e) {
  console.error("precompute-map-zones error:", e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  if (testUserId) await admin.auth.admin.deleteUser(testUserId).catch(() => {});
}
