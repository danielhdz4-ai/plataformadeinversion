import type { SupabaseClient, User } from "@supabase/supabase-js";

type JwtClaims = {
  sub?: string;
  email?: string;
  role?: string;
  user_metadata?: Record<string, unknown>;
  app_metadata?: Record<string, unknown>;
};

/** Verifica el access token en local (JWKS / getClaims) sin round-trip a Auth /user. */
export async function userFromVerifiedClaims(
  supabase: SupabaseClient
): Promise<User | null> {
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) return null;
  const c = data.claims as JwtClaims;
  const id = c.sub;
  if (!id) return null;
  return {
    id,
    email: c.email,
    role: c.role,
    user_metadata: c.user_metadata ?? {},
    app_metadata: c.app_metadata ?? {},
  } as User;
}