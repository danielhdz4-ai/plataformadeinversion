import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { safeNext } from "@/lib/auth-helpers";
import { sendAccountWelcomeOnce } from "@/lib/email/account-welcome";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const next = safeNext(searchParams.get("next"));
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const fail = () => NextResponse.redirect(`${origin}/iniciar-sesion?error=callback`);

  if (searchParams.get("error")) return fail();

  let userId: string | undefined;
  try {
    const supabase = await createClient();
    if (code) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) return fail();
      userId = data.user?.id;
    } else if (tokenHash && type) {
      const { data, error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
      if (error) return fail();
      userId = data.user?.id;
    } else {
      return fail();
    }
  } catch {
    return fail();
  }

  if (userId) {
    try {
      await sendAccountWelcomeOnce(userId);
    } catch (e) {
      console.warn("[auth] welcome email", e);
    }
  }

  return NextResponse.redirect(`${origin}${next}`);
}
