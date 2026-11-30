/** Modelo Gemini por defecto (override con GEMINI_MODEL). */
export function geminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
}

/** Si el modelo configurado devuelve 404, probar estos (Google retira 2.0-flash, etc.). */
export function geminiModelFallbacks(): string[] {
  const primary = geminiModel();
  const chain = [
    primary,
    "gemini-2.5-flash",
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite",
  ];
  return [...new Set(chain.filter(Boolean))];
}

/** Servidor: IA solo para planes con cuota (Starter/Plus) salvo override dev `AI_PREMIUM_GATE=0`. */
export function serverAllowsAiAnalysisForPlan(canUseAi: boolean): boolean {
  if (process.env.AI_PREMIUM_GATE === "0") return true;
  return canUseAi;
}

/** Cliente: preferir `useEntitlements().canUseAiAnalysis`; legacy env por compatibilidad. */
export function isAiPremiumGated(): boolean {
  return process.env.NEXT_PUBLIC_AI_PREMIUM_GATE === "1";
}
