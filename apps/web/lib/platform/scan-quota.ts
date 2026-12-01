import { PLANS, type PlanId } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";

export async function scansUsedThisMonth(userId: string): Promise<number> {
  const start = new Date();
  start.setUTCDate(1);
  start.setUTCHours(0, 0, 0, 0);
  const admin = createAdminClient();
  const { count, error } = await admin
    .from("scans")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", start.toISOString())
    .neq("status", "failed");
  if (error) {
    console.warn("scan quota count", error.message);
    return 0;
  }
  return count ?? 0;
}

export function scanMonthlyLimit(planId: PlanId): number | null {
  return PLANS[planId].limits.scansPerMonth;
}

export async function assertScanQuota(
  userId: string,
  planId: PlanId
): Promise<{ ok: true } | { ok: false; used: number; limit: number }> {
  const limit = scanMonthlyLimit(planId);
  if (limit == null) return { ok: true };
  if (limit <= 0) return { ok: false, used: 0, limit: 0 };
  const used = await scansUsedThisMonth(userId);
  if (used >= limit) return { ok: false, used, limit };
  return { ok: true };
}