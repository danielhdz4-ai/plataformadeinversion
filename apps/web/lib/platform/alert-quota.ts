import { PLANS, type PlanId } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";

export async function activeAlertsCount(userId: string): Promise<number> {
  const admin = createAdminClient();
  const { count, error } = await admin
    .from("alert_subscriptions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("paused", false);
  if (error) {
    if (error.message.includes("does not exist")) return 0;
    console.warn("alert quota count", error.message);
    return 0;
  }
  return count ?? 0;
}

export function alertLimit(planId: PlanId): number | null {
  return PLANS[planId].limits.alerts;
}

export async function assertAlertQuota(
  userId: string,
  planId: PlanId
): Promise<{ ok: true } | { ok: false; used: number; limit: number }> {
  const limit = alertLimit(planId);
  if (limit == null) return { ok: true };
  if (limit <= 0) return { ok: false, used: 0, limit: 0 };
  const used = await activeAlertsCount(userId);
  if (used >= limit) return { ok: false, used, limit };
  return { ok: true };
}