import { postLoginPath } from "@/lib/auth-helpers";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

/** Si ya hay sesión admin, no mostrar login de inversor. */
export async function RedirectAdminIfLoggedIn({ nextPath }: { nextPath: string | null }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return null;
  const target = postLoginPath(user.email, nextPath);
  if (target.startsWith("/admin")) redirect(target);
  return null;
}