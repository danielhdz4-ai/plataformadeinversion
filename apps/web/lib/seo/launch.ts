/**
 * Puerta de lanzamiento SEO (PROMPT 17).
 * Pre-lanzamiento: `SEO_LAUNCH=off` (default hasta G1–G10 PASS).
 */
export function isSeoLaunchEnabled(): boolean {
  const v = process.env.SEO_LAUNCH ?? process.env.NEXT_PUBLIC_SEO_LAUNCH ?? "off";
  if (v === "off" || v === "0" || v === "false") return false;
  return v === "on" || v === "1" || v === "true";
}

/** Home pública: escaparate solo verificado (conf A/B). Pre-lanzamiento: `off` (default). */
export function isHomeVerifiedShowcaseEnabled(): boolean {
  const v = process.env.HOME_VERIFIED ?? process.env.NEXT_PUBLIC_HOME_VERIFIED ?? "off";
  if (v === "off" || v === "0" || v === "false") return false;
  return v === "on" || v === "1" || v === "true";
}

/** Referencia histórica PROMPT 17: umbral de contenido local (sitemap/quality), no bloquea robots. */
export const SEO_LOCAL_INDEX_MIN_VERIFIED = 15;

export function shouldIndexSeoLanding(_verifiedCount?: number): boolean {
  return isSeoLaunchEnabled();
}

export function seoLandingRobots(_verifiedCount?: number) {
  const indexable = isSeoLaunchEnabled();
  return {
    noindex: !indexable,
    follow: true as const,
  };
}