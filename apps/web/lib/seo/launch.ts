/**
 * Landings SEO (PROMPT 17).
 * Por defecto **indexables** (`SEO_LAUNCH` = on). Solo `SEO_LAUNCH=off` fuerza noindex.
 */
export function isSeoLaunchEnabled(): boolean {
  const v = process.env.SEO_LAUNCH ?? process.env.NEXT_PUBLIC_SEO_LAUNCH ?? "on";
  if (v === "off" || v === "0" || v === "false") return false;
  return v === "on" || v === "1" || v === "true" || v === "";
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