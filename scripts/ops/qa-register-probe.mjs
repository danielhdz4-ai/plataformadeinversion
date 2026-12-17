import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";
loadJobEnv();
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const svc = process.env.SUPABASE_SERVICE_ROLE_KEY;
const admin = createClient(url, svc, { auth: { persistSession: false, autoRefreshToken: false } });
const email = `beta-${Date.now()}@radarinversion.com`;
const password = `Beta!${Date.now().toString(36)}9Aa`;
console.log("email", email);
// 1) SIGNUP via anon (como la web)
const anonC = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
const { data: su, error: suErr } = await anonC.auth.signUp({ email, password, options: { emailRedirectTo: "https://radarinversion.com/auth/callback?next=/app/inicio", data: { terms_accepted_at: new Date().toISOString() } } });
console.log("1 signup:", suErr ? "ERR "+suErr.message : `ok user=${su.user?.id} session=${!!su.session} confirmed=${su.user?.email_confirmed_at ?? null} identities=${su.user?.identities?.length}`);
// 2) admin: confirmar email (simula clic enlace Resend) y comprobar identidad
const list = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
const found = list.data.users.find(u => u.email === email);
console.log("2 admin sees user:", !!found, "confirmed:", found?.email_confirmed_at ?? null);
if (found && !found.email_confirmed_at) {
  const upd = await admin.auth.admin.updateUserById(found.id, { email_confirm: true });
  console.log("2b admin confirm:", upd.error ? "ERR" : "ok");
}
// 3) LOGIN
const { data: li, error: liErr } = await anonC.auth.signInWithPassword({ email, password });
console.log("3 login:", liErr ? "ERR "+liErr.message : `ok session=${!!li.session} tokenlen=${li.session?.access_token?.length}`);
// 4) getUser con token
if (li.session) {
  const g = await admin.auth.getUser(li.session.access_token);
  console.log("4 getUser:", g.error ? "ERR" : `ok email=${g.data.user?.email}`);
  // 5) LOGOUT
  const { error: loErr } = await anonC.auth.signOut();
  console.log("5 logout:", loErr ? "ERR "+loErr.message : "ok");
  const g2 = await admin.auth.getUser(li.session.access_token);
  console.log("5b token tras logout (revocado esperado):", g2.error ? "revocado/"+g2.error.message.slice(0,40) : "sigue valido");
}
// 6) RECUPERACION de contraseña (resetPasswordForEmail)
const { error: rpErr } = await anonC.auth.resetPasswordForEmail(email, { redirectTo: "https://radarinversion.com/auth/reset-password" });
console.log("6 reset email:", rpErr ? "ERR "+rpErr.message : "ok (correo enviado)");
// 7) cambiar password (simulando enlace) y login con nueva
if (found) {
  const pw2 = `New!${Date.now().toString(36)}9Zz`;
  await admin.auth.admin.updateUserById(found.id, { password: pw2 });
  const { error: li2Err } = await anonC.auth.signInWithPassword({ email, password: pw2 });
  console.log("7 login con nueva pass:", li2Err ? "ERR "+li2Err.message : "ok");
  // 8) Google providers habilitados?
  const settings = await admin.auth.admin.getUserById(found.id);
  console.log("8 app_metadata providers:", settings.data.user?.app_metadata?.providers);
  // cleanup
  await admin.auth.admin.deleteUser(found.id);
  console.log("cleanup: usuario de prueba eliminado");
}
