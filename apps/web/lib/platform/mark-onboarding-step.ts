import type { OnboardingStep } from "@/lib/platform/onboarding";

const sent = new Set<OnboardingStep>();

/** Marca un paso del onboarding freemium (una vez por pestaña). */
export function markOnboardingStep(step: OnboardingStep) {
  if (sent.has(step)) return;
  sent.add(step);
  void fetch("/api/me/onboarding", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ step }),
  }).catch(() => {});
}