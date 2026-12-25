import { isAdminEmail } from "@/lib/admin";
import { hasComplimentaryPlus } from "@/lib/plus-grants";
import { PLANS, type PlanId } from "@/lib/plans";
import { createClient } from "@/lib/supabase/server";
import { userFromVerifiedClaims } from "@/lib/supabase/verify-session";
import type { User } from "@supabase/supabase-js";

/** Plan efectivo del usuario autenticado (o Gratis si no hay sesión). */
export async function resolvePlanId(user: User | null): Promise<PlanId> {
  if (!user) return "free";
  if (isAdminEmail(user.email) || hasComplimentaryPlus(user.email)) return "plus";
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("subscriptions")
      .select("plan, status")
      .eq("user_id", user.id)
      .maybeSingle();
    if (!data) return "free";
    const status = data.status as string;
    const active = status === "active" || status === "trialing" || status === "past_due";
    const plan = data.plan as PlanId;
    if (active && (plan === "starter" || plan === "plus")) return plan;
    return "free";
  } catch {
    return "free";
  }
}

export async function getOptionalAuthUser(): Promise<User | null> {
  const supabase = await createClient();
  return userFromVerifiedClaims(supabase);
}

export async function getRequestPlanContext(): Promise<{
  user: User | null;
  planId: PlanId;
  isAdmin: boolean;
}> {
  const user = await getOptionalAuthUser();
  const isAdmin = isAdminEmail(user?.email);
  const planId = await resolvePlanId(user);
  return { user, planId, isAdmin };
}

export function planLabel(planId: PlanId): string {
  return PLANS[planId].name;
}