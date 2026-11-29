import { entitlementsFor } from "@/lib/platform/entitlements";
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
  return NextResponse.json({
    ...ent,
    email: user?.email ?? null,
    isAdmin,
    planLabel: planLabel(ent.planId),
  });
}