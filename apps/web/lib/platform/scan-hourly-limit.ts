import { createAdminClient } from "@/lib/supabase/admin";

/** Antiabuso burst: escaneos creados en la última hora (A4). */
const DEFAULT_HOURLY_SCAN_CREATES = 8;

export function scanHourlyCreateLimit(): number {
  const n = Number(process.env.SCAN_HOURLY_CREATE_LIMIT ?? String(DEFAULT_HOURLY_SCAN_CREATES));
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : DEFAULT_HOURLY_SCAN_CREATES;
}

export async function scansCreatedInLastHour(userId: string): Promise<number> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const admin = createAdminClient();
  const { count, error } = await admin
    .from("scans")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", since);
  if (error) {
    console.warn("scan hourly count", error.message);
    return 0;
  }
  return count ?? 0;
}

export async function assertScanHourlyCreateLimit(
  userId: string
): Promise<{ ok: true } | { ok: false; used: number; limit: number }> {
  const limit = scanHourlyCreateLimit();
  const used = await scansCreatedInLastHour(userId);
  if (used >= limit) return { ok: false, used, limit };
  return { ok: true };
}