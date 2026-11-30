import { sendAccountWelcomeOnce } from "@/lib/email/account-welcome";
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

  const result = await sendAccountWelcomeOnce(user.id);
  return NextResponse.json(result, { status: result.sent || result.reason === "already_sent" ? 200 : 503 });
}