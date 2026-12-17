/**
 * QA registro / email / login / logout / recuperación con cuenta nueva (Prompt 23 §5).
 *
 * Crea una cuenta de prueba @radarinversion.com, simula el clic de confirmación de email
 * (admin email_confirm — en producción Supabase con Resend), hace login, logout y
 * recuperación de contraseña, y elimina la cuenta. No toca pagos/checkout.
 *
 *   node --env-file=.env.local scripts/ops/qa-register-probe.mjs
 */
import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

loadJobEnv();
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const svc = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !anon || !svc) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
const admin = createClient(url, svc, { auth: { persistSession: false, autoRefreshToken: false } });
const email = `beta-${Date.now()}@radarinversion.com`;
const password = `Beta!${Date.now().toString(36)}9Aa`;
const password2 = `New!${Date.now().toString(36)}9Zz`;
let created = null;
const step = (n, ok, detail) => console.log(`${ok ? "[OK]" : "[FAIL]"} ${n}: ${detail}`);

try {
  // 1) Registro correo/contraseña (igual que la web: anon key + signUp)
  const anonC = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: su, error: suErr } = await anonC.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: "https://radarinversion.com/auth/callback?next=/app/inicio",
      data: { terms_accepted_at: new Date().toISOString() },
    },
  });
  if (suErr || !su?.user) throw new Error(`signUp falló: ${suErr?.message ?? "sin usuario"}`);
  created = su.user;
  step("1. registro email+contraseña", true,
    `user=${created.id.slice(0, 8)}… confirmado=${Boolean(created.email_confirmed_at)} session=${Boolean(su.session)}`);

  // 2) Confirmación de email (en prod la hace Supabase/Resend con el enlace; aquí admin)
  if (!created.email_confirmed_at) {
    const upd = await admin.auth.admin.updateUserById(created.id, { email_confirm: true });
    step("2. confirmación de email", !upd.error, upd.error ? upd.error.message : "confirmado vía admin (simula clic Resend)");
  } else {
    step("2. confirmación de email", true, "confirmado en el signup (auto-confirm Supabase prod)");
  }

  // 3) Login
  const { data: li, error: liErr } = await anonC.auth.signInWithPassword({ email, password });
  if (liErr || !li?.session) throw new Error(`login falló: ${liErr?.message ?? "sin sesión"}`);
  step("3. login", true, `session=${Boolean(li.session)} token=${li.session.access_token.length} chars`);

  // 4) getSession / getUser con token
  const g = await admin.auth.getUser(li.session.access_token);
  step("4. getUser con token", !g.error && g.data.user?.email === email, g.error ? g.error.message : `email=${g.data.user?.email}`);

  // 5) Logout + token revocado
  const { error: loErr } = await anonC.auth.signOut();
  const g2 = await admin.auth.getUser(li.session.access_token);
  step("5. logout", !loErr, `signOut=${loErr ? "ERR" : "ok"} · token tras logout=${g2.error ? "revocado" : "válido"}`);

  // 6) Recuperación de contraseña (correo de reset vía Resend/Supabase)
  const { error: rpErr } = await anonC.auth.resetPasswordForEmail(email, {
    redirectTo: "https://radarinversion.com/auth/reset-password",
  });
  step("6. recuperación de contraseña (reset email)", !rpErr, rpErr ? rpErr.message : "correo de recuperación enviado");

  // 7) Cambio de contraseña (simula enlace de recuperación) + login con la nueva
  const upd2 = await admin.auth.admin.updateUserById(created.id, { password: password2 });
  const { error: li2Err } = await anonC.auth.signInWithPassword({ email, password: password2 });
  step("7. login con contraseña nueva", !upd2.error && !li2Err, li2Err ? li2Err.message : "ok");

  // 8) Google OAuth habilitado en Supabase prod (302 a accounts.google.com)
  const authz = await fetch(`${url}/auth/v1/authorize?provider=google&redirect_to=https://radarinversion.com/auth/callback`, {
    redirect: "manual",
  });
  const loc = authz.headers.get("location") ?? "";
  step("8. proveedor Google habilitado", authz.status === 302 && loc.includes("accounts.google.com"),
    `status=${authz.status} → ${loc.slice(0, 60)}…`);
} catch (e) {
  step("error", false, e instanceof Error ? e.message : String(e));
} finally {
  if (created?.id) {
    const del = await admin.auth.admin.deleteUser(created.id);
    console.log(`${del.error ? "[FAIL]" : "[OK]"} limpieza: ${del.error ? del.error.message : "cuenta de prueba eliminada"}`);
  }
}
