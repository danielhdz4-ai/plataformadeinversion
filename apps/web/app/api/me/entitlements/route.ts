import { entitlementsFor } from "@/lib/platform/entitlements";
import { scanMonthlyLimit, scansUsedThisMonth } from "@/lib/platform/scan-quota";
import { getRequestPlanContext, planLabel } from "@/lib/platform/plan-context";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Plan y permisos de la sesión actual (para paywalls en cliente). */
export async function GET() {
  const { user, planId, isAdmin } = await getRequestPlanContext();
  const ent = entitlementsFor(isAdmin ? "plus" : planId, { loggedIn: Boolean(user) });
  if (isAdmin) {
    ent.planId = "plus";
    ent.planName = "Administrador";
    ent.previewMode = false;
    ent.isPaid = true;
    ent.canViewSourcePortal = true;
    ent.canViewFullListing = true;
    ent.canViewMarketAnalysis = true;
    ent.canUseAiAnalysis = true;
    ent.canExportListings = true;
    ent.showcaseLimit = null;
  }
  let scansUsed = 0;
  let scansLimit: number | null = scanMonthlyLimit(ent.planId);
  if (user && !isAdmin) {
    scansUsed = await scansUsedThisMonth(user.id);
  }
  if (isAdmin) scansLimit = null;

  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;

  return NextResponse.json({
    ...ent,
    email: user?.email ?? null,
    isAdmin,
    planLabel: planLabel(ent.planId),
    scansUsed,
    scansLimit,
    scansRemaining:
      scansLimit == null ? null : Math.max(0, scansLimit - scansUsed),
    onboardingSteps: (meta.onboarding_steps as Record<string, string> | undefined) ?? null,
    onboardingDismissedAt: (meta.onboarding_dismissed_at as string | undefined) ?? null,
    onboardingCompletedAt: (meta.onboarding_completed_at as string | undefined) ?? null,
  });
}