import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { isOnboardingStep, ONBOARDING_STEPS } from "@/lib/platform/onboarding";

/** Marca progreso del onboarding freemium en user_metadata (idempotente). */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: authData, error: authErr } = await supabase.auth.getUser();
  const user = authData.user;
  if (authErr || !user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    step?: string;
    dismiss?: boolean;
  };

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const prev = (meta.onboarding_steps ?? {}) as Record<string, string>;
  const nextSteps = { ...prev };

  if (body.dismiss) {
    await supabase.auth.updateUser({
      data: {
        ...meta,
        onboarding_dismissed_at: new Date().toISOString(),
        onboarding_steps: nextSteps,
      },
    });
    return NextResponse.json({ ok: true, dismissed: true, steps: nextSteps });
  }

  if (!isOnboardingStep(body.step)) {
    return NextResponse.json({ error: "step_invalid" }, { status: 400 });
  }

  nextSteps[body.step] = new Date().toISOString();
  const allDone = ONBOARDING_STEPS.every((s) => Boolean(nextSteps[s]));
  const patch: Record<string, unknown> = {
    ...meta,
    onboarding_steps: nextSteps,
  };
  if (allDone && !meta.onboarding_completed_at) {
    patch.onboarding_completed_at = new Date().toISOString();
  }

  await supabase.auth.updateUser({ data: patch });
  return NextResponse.json({
    ok: true,
    step: body.step,
    steps: nextSteps,
    completed: Boolean(patch.onboarding_completed_at),
  });
}