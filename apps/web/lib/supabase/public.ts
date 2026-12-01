import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Cliente anónimo sin cookies: permite renderizado estático/ISR de la web
 * pública. Solo lee datos que ya son públicos (RLS aplica).
 */
export function createPublicClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
