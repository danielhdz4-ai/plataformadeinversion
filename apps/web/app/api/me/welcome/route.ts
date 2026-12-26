import { sendAccountWelcomeOnce } from "@/lib/email/account-welcome";
import { notifyAdminNewSignupOnce } from "@/lib/email/notify-admin-new-signup";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

/** Dispara el correo de bienvenida (idempotente). */
export async function POST(request: Request) {
  const supabase = await createClient();
  const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  const { data: authData, error: authErr } = bearer
    ? await supabase.auth.getUser(bearer)
    : await supabase.auth.getUser();
  const user = authData.user;
  if (authErr || !user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const [result, adminNotify] = await Promise.all([
    sendAccountWelcomeOnce(user.id),
    notifyAdminNewSignupOnce(user.id),
  ]);

  const ok =
    (result.sent || result.reason === "already_sent") &&
    (adminNotify.sent || adminNotify.reason === "already_sent" || adminNotify.reason === "not_real_client");

  return NextResponse.json(
    { welcome: result, adminNotify },
    { status: ok ? 200 : 503 },
  );
}