import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { postLoginPath } from "@/lib/auth-helpers";
import { sendAccountWelcomeOnce } from "@/lib/email/account-welcome";
import { notifyAdminNewSignupOnce } from "@/lib/email/notify-admin-new-signup";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const fail = () => NextResponse.redirect(`${origin}/iniciar-sesion?error=callback`);

  if (searchParams.get("error")) return fail();

  let userId: string | undefined;
  let userEmail: string | undefined;
  try {
    const supabase = await createClient();
    if (code) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) return fail();
      userId = data.user?.id;
      userEmail = data.user?.email ?? undefined;
    } else if (tokenHash && type) {
      const { data, error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
      if (error) return fail();
      userId = data.user?.id;
      userEmail = data.user?.email ?? undefined;
    } else {
      return fail();
    }
  } catch {
    return fail();
  }

  if (userId) {
    try {
      await Promise.all([sendAccountWelcomeOnce(userId), notifyAdminNewSignupOnce(userId)]);
    } catch (e) {
      console.warn("[auth] post-signup emails", e);
    }
  }

  const destination = postLoginPath(userEmail, searchParams.get("next"));
  return NextResponse.redirect(`${origin}${destination}`);
}
