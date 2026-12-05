/**
 * Puerta de lanzamiento SEO (PROMPT 17).
 * Pre-lanzamiento: `SEO_LAUNCH=off` (default hasta G1–G10 PASS).
 */
function envOn(key: string, nextKey: string, productionDefault: boolean): boolean {
  const v = process.env[key] ?? process.env[nextKey];
  if (v === "off" || v === "0" || v === "false") return false;
  if (v === "on" || v === "1" || v === "true") return true;
  if (v == null || v === "") {
    return productionDefault && (process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production");
  }
  return false;
}

export function isSeoLaunchEnabled(): boolean {
  return envOn("SEO_LAUNCH", "NEXT_PUBLIC_SEO_LAUNCH", false);
}

/** Home pública: escaparate solo verificado (conf A/B). */
export function isHomeVerifiedShowcaseEnabled(): boolean {
  return envOn("HOME_VERIFIED", "NEXT_PUBLIC_HOME_VERIFIED", false);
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