import { isAdminEmail } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import type { User } from "@supabase/supabase-js";

export async function requireAdminUser(): Promise<
  { ok: true; user: User } | { ok: false; status: number; error: string }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }
  const admin =
    user.app_metadata?.role === "admin" || isAdminEmail(user.email);
  if (!admin) {
    return { ok: false, status: 403, error: "Forbidden" };
  }
  return { ok: true, user };
}