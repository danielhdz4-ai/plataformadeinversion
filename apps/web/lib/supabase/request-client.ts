import { isOpenAccess, openAccessUserId } from "@/lib/open-access";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { userFromVerifiedClaims } from "@/lib/supabase/verify-session";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { User } from "@supabase/supabase-js";

/** Cliente con sesión del usuario (RLS en scans, guardados, perfil). */
export async function getDbClient(): Promise<SupabaseClient> {
  if (isOpenAccess()) return createAdminClient();
  return createClient();
}

/** Catálogo premium: solo servidor (PostgREST anon/authenticated sin SELECT). */
export function getCatalogDb(): SupabaseClient {
  return createAdminClient();
}

/** Tras validar sesión, usa service_role en servidor (catálogo no expuesto por PostgREST). */
export async function requireAppUserPrivileged(): Promise<
  { ok: true; user: User; supabase: SupabaseClient } | { ok: false; status: number; error: string }
> {
  const auth = await requireAppUser();
  if (!auth.ok) return auth;
  return { ok: true, user: auth.user, supabase: createAdminClient() };
}

export async function requireAppUser(): Promise<
  { ok: true; user: User; supabase: SupabaseClient } | { ok: false; status: number; error: string }
> {
  if (isOpenAccess()) {
    const supabase = createAdminClient();
    return {
      ok: true,
      user: { id: openAccessUserId() } as User,
      supabase,
    };
  }

  const supabase = await createClient();
  const user = await userFromVerifiedClaims(supabase);
  if (!user) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }
  return { ok: true, user, supabase };
}
