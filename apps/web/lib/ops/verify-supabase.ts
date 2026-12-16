import { createAdminClient } from "@/lib/supabase/admin";

export type SupabaseProbe = {
  configured: boolean;
  host: string | null;
  reachable: boolean;
  listingsOk: boolean;
  listingsCount: number | null;
  error: string | null;
};

export function supabaseHostFromEnv(): string | null {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!raw) return null;
  try {
    return new URL(raw).hostname;
  } catch {
    return null;
  }
}

/** Una fila — evita COUNT(*) sobre ~60k filas en cada health/keepalive (egress + logs Free). */
export async function probeSupabaseLight(): Promise<SupabaseProbe> {
  const host = supabaseHostFromEnv();
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!configured) {
    return {
      configured: false,
      host,
      reachable: false,
      listingsOk: false,
      listingsCount: null,
      error: "missing_supabase_env",
    };
  }
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.from("listings").select("id").limit(1).maybeSingle();
    if (error) {
      const schemaMissing =
        error.code === "PGRST205" ||
        /Could not find the table|schema cache/i.test(error.message ?? "");
      return {
        configured: true,
        host,
        reachable: schemaMissing,
        listingsOk: false,
        listingsCount: null,
        error: schemaMissing ? "schema_missing_listings" : error.message,
      };
    }
    return {
      configured: true,
      host,
      reachable: true,
      listingsOk: Boolean(data?.id),
      listingsCount: null,
      error: data?.id ? null : "listings_empty",
    };
  } catch (e) {
    return {
      configured: true,
      host,
      reachable: false,
      listingsOk: false,
      listingsCount: null,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}

/** Ping con conteo exacto — solo auditorías / health profundo. */
export async function probeSupabase(): Promise<SupabaseProbe> {
  const host = supabaseHostFromEnv();
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!configured) {
    return {
      configured: false,
      host,
      reachable: false,
      listingsOk: false,
      listingsCount: null,
      error: "missing_supabase_env",
    };
  }

  try {
    const admin = createAdminClient();
    const { count, error } = await admin.from("listings").select("id", { count: "exact", head: true });
    if (error) {
      const schemaMissing =
        error.code === "PGRST205" ||
        /Could not find the table|schema cache/i.test(error.message ?? "");
      return {
        configured: true,
        host,
        reachable: schemaMissing,
        listingsOk: false,
        listingsCount: null,
        error: schemaMissing ? "schema_missing_listings" : error.message,
      };
    }
    return {
      configured: true,
      host,
      reachable: true,
      listingsOk: true,
      listingsCount: count ?? 0,
      error: null,
    };
  } catch (e) {
    return {
      configured: true,
      host,
      reachable: false,
      listingsOk: false,
      listingsCount: null,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}

type SpatialCache = { ready: boolean; error: string | null; at: number };
let spatialCache: SpatialCache | null = null;

function spatialFunctionMissing(message: string): boolean {
  return /could not find the function|schema cache/i.test(message);
}

/** ¿Existe `rent_comparables_near` con `fresh_days`? Un RPC, sin COUNT ni sample de listings. */
export async function probeSpatialRpc(): Promise<{ ready: boolean; error: string | null }> {
  if (spatialCache && Date.now() - spatialCache.at < 10 * 60_000) {
    return { ready: spatialCache.ready, error: spatialCache.error };
  }
  try {
    const admin = createAdminClient();
    const { error } = await admin.rpc("rent_comparables_near", {
      p_listing_id: "00000000-0000-4000-8000-000000000001",
      max_m: 1200,
      lim: 1,
      fresh_days: 7,
    });
    if (!error) {
      spatialCache = { ready: true, error: null, at: Date.now() };
      return { ready: true, error: null };
    }
    const msg = error.message ?? "rpc_error";
    const ready = !spatialFunctionMissing(msg);
    spatialCache = { ready, error: ready ? null : msg, at: Date.now() };
    return { ready, error: ready ? null : msg };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const ready = !spatialFunctionMissing(msg);
    spatialCache = { ready, error: ready ? null : msg, at: Date.now() };
    return { ready, error: ready ? null : msg };
  }
}