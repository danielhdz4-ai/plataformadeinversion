/**
 * Prueba del plan Gratis en pantalla (Prompt 23 follow-up §6).
 *
 * Crea un usuario nuevo (sin suscripción = plan Free, tope 48 fichas), comprueba la API
 * y abre Inicio + Oportunidades con Playwright para ver el aviso y el recorte a 48.
 *
 *   node --env-file=.env.local scripts/ops/probe-free-plan.mjs [https://radarinversion.com]
 */
import { createClient } from "@supabase/supabase-js";
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Carga .env.local de la raíz si no se pasó --env-file.
const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../..");
for (const f of [".env.local", "apps/web/.env.local"]) {
  try {
    for (const line of readFileSync(join(repoRoot, f), "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  } catch {}
}

const BASE = (process.argv[2] ?? "https://radarinversion.com").replace(/\/$/, "");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const svc = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !anonKey || !svc) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const admin = createClient(url, svc, { auth: { persistSession: false, autoRefreshToken: false } });
const email = `free-plan-${Date.now()}@radarinversion.com`;
const password = `Free!${Date.now().toString(36)}9Aa`;
const { data: created, error: ce } = await admin.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
});
if (ce || !created?.user) {
  console.error("createUser:", ce?.message);
  process.exit(1);
}
const userId = created.user.id;

// Por defecto un usuario nuevo está en "free". Confirmamos que no tiene suscripción pagada.
const { data: sub } = await admin
  .from("subscriptions")
  .select("plan")
  .eq("user_id", userId)
  .maybeSingle();
console.log("usuario:", email, "userId:", userId.slice(0, 8), "subscription.plan:", sub?.plan ?? "(ninguna → free)");

const anon = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
const { data: si, error: se } = await anon.auth.signInWithPassword({ email, password });
if (se || !si?.session) {
  console.error("signIn:", se?.message);
  process.exit(1);
}
const ref = new URL(url).hostname.split(".")[0];
const cookie = `sb-${ref}-auth-token=base64-${Buffer.from(JSON.stringify(si.session), "utf8").toString("base64url")}`;
const authed = { cookie };

const out = [];
const check = (name, ok, detail = "") => {
  out.push({ ok, name, detail });
  console.log(`${ok ? "✓" : "✗"} ${name}${detail ? " — " + detail : ""}`);
};

// ── API ────────────────────────────────────────────────────────────────────────
{
  // Misma petición que hace la UI: /api/opportunities?limit=100&pins=0 (sin showcase=1).
  const r = await fetch(`${BASE}/api/opportunities?limit=100&pins=0`, { headers: authed });
  const j = await r.json().catch(() => ({}));
  const n = Array.isArray(j.items) ? j.items.length : -1;
  check("API Free: /api/opportunities devuelve 48 fichas", r.status === 200 && n === 48, `items=${n} status=${r.status}`);
  check(
    "API Free: hiddenByPlan > 0 (hay más de 48 en catálogo)",
    (j.hiddenByPlan ?? 0) > 0,
    `hiddenByPlan=${j.hiddenByPlan} totalQualified=${j.totalQualified}`
  );
  check("API Free: plan=free / showcaseLimit=48", j.plan === "free" && j.showcaseLimit === 48, `plan=${j.plan} showcaseLimit=${j.showcaseLimit}`);
  const { data: ent } = await anon.auth.getUser();
  void ent;
  const c = await fetch(`${BASE}/api/opportunities/count`, { headers: authed });
  const cj = await c.json().catch(() => ({}));
  check("API Free: contador listableVisible = showcase (351)", cj.listableVisible === cj.showcaseVisible && cj.listableVisible === 351, `listableVisible=${cj.listableVisible} showcaseVisible=${cj.showcaseVisible}`);
  // source_url redactado en Free
  const firstWithUrl = (j.items ?? []).find((it) => "sourceUrl" in it || "source_url" in it);
  check(
    "API Free: source_url redactado (no enlace al portal)",
    !firstWithUrl || (firstWithUrl.sourceUrl == null && firstWithUrl.source_url == null),
    firstWithUrl ? `sourceUrl=${firstWithUrl.sourceUrl ?? firstWithUrl.source_url}` : "sin campos"
  );
}

// ── UI con Playwright ─────────────────────────────────────────────────────────
mkdirSync("qa-free", { recursive: true });
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await context.addCookies([
    {
      name: `sb-${ref}-auth-token`,
      value: `base64-${Buffer.from(JSON.stringify(si.session), "utf8").toString("base64url")}`,
      domain: new URL(BASE).hostname,
      path: "/",
      httpOnly: false,
      secure: true,
      sameSite: "Lax",
    },
  ]);
  const page = await context.newPage();
  page.on("response", async (r) => {
    if (r.url().includes("/api/opportunities")) {
      const j = await r.json().catch(() => null);
      console.log("  RESP", r.status(), r.url().replace(BASE, "").slice(0, 60), "items=", j?.items?.length, "totalQualified=", j?.totalQualified, "listableVisible=", j?.listableVisible);
    }
  });

  // Inicio
  await page.goto(`${BASE}/app/inicio`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(2500);
  const inicioText = await page.locator("body").innerText().catch(() => "");
  const inicioShot = "qa-free/inicio-free.png";
  await page.screenshot({ path: inicioShot, fullPage: false });
  check("UI Inicio: carga autenticada", !/iniciar sesión|entrar/i.test(inicioText.slice(0, 400)) || inicioText.length > 500, `${inicioText.length} chars`);
  const mostrar48 = /(ves hasta|mostramos|hasta)\s+48\s+(inmuebles|fichas|oportunidades)/i.test(inicioText);
  check(
    "UI Inicio: texto de límite del plan Gratis con 48 (no 10)",
    mostrar48,
    mostrar48 ? (inicioText.match(/[^.\n]*(48 inmuebles|48 fichas|48 oportunidades)[^.\n]*/i)?.[0] ?? "48 encontrado") : "no se encontró texto con 48"
  );
  const dice10 = /hasta 10 (inmuebles|oportunidades|fichas)/i.test(inicioText);
  check("UI Inicio: sin textos obsoletos «hasta 10»", !dice10, dice10 ? "aparece 'hasta 10'" : "ok");
  const cta = /Conoce Starter y Plus|Quitar límites|Ver Starter|Premium/i.test(inicioText);
  check("UI Inicio: CTA de mejora visible", cta, cta ? "CTA presente" : "sin CTA");
  // El KPI anima al entrar en pantalla (IntersectionObserver): hacemos scroll hasta él.
  await page.locator("text=OPORTUNIDADES ACTIVAS").first().scrollIntoViewIfNeeded().catch(() => {});
  await page.waitForTimeout(400);
  let kpiVal = null;
  for (let i = 0; i < 16; i++) {
    const t = await page.locator("body").innerText().catch(() => "");
    const mm = t.match(/oportunidades activas\s*\n?\s*([\d.,]+)/i);
    kpiVal = mm?.[1] ?? null;
    if (kpiVal && kpiVal.replace(/[.,\s]/g, "") === "351") break;
    await page.waitForTimeout(500);
  }
  console.log("  KPI Oportunidades activas (Inicio):", kpiVal ?? "(no capturado)");
  check("UI Inicio: KPI Oportunidades activas = 351", kpiVal?.replace(/[.,\s]/g, "") === "351", `valor=${kpiVal ?? "?"}`);
  const inicioPaywall = inicioText.match(/[^\n]*plan Gratis[^\n]*/i);
  console.log("  aviso Inicio:", inicioPaywall?.[0] ?? "(ninguno)");

  // Oportunidades
  await page.goto(`${BASE}/app/oportunidades`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(3500);
  const opsText = await page.locator("body").innerText().catch(() => "");
  await page.screenshot({ path: "qa-free/oportunidades-free.png", fullPage: false });
  const cards = await page.locator("article[data-listing-id]").count().catch(() => 0);
  check("UI Oportunidades: tarjetas (article[data-listing-id]) cargadas", cards > 0, `tarjetas=${cards}`);
  check("UI Oportunidades: exactamente 48 tarjetas en pantalla", cards === 48, `tarjetas=${cards}`);
  const opsBanner = /solo mostramos 48 inmuebles|48 inmuebles/i.test(opsText);
  check("UI Oportunidades: aviso «solo mostramos 48 inmuebles»", opsBanner, opsBanner ? "aviso encontrado" : "sin aviso");
  const m = opsText.match(/[^.\n]*solo mostramos[^.\n]*/i);
  console.log("  aviso Oportunidades:", m?.[0] ?? "(ninguno)");

  await context.close();
} finally {
  await browser.close();
}

await admin.auth.admin.deleteUser(userId).catch(() => {});
const failed = out.filter((c) => !c.ok).length;
console.log(`\n${out.length - failed}/${out.length} comprobaciones OK · capturas en qa-free/`);
process.exitCode = failed ? 1 : 0;
