/**
 * Gate PROMPT 16: landings SEO construidas pero no indexadas hasta G1–G10 PASS.
 * Activar en Vercel: `SEO_LAUNCH=on` (y opcional `NEXT_PUBLIC_SEO_LAUNCH=on` para cliente).
 */
export function isSeoLaunchEnabled(): boolean {
  const v = process.env.SEO_LAUNCH ?? process.env.NEXT_PUBLIC_SEO_LAUNCH ?? "off";
  return v === "on" || v === "1" || v === "true";
}

/** Mínimo de inmuebles verificados para indexar una landing local. */
export const SEO_LOCAL_INDEX_MIN_VERIFIED = 15;

export function shouldIndexSeoLanding(verifiedCount: number): boolean {
  return isSeoLaunchEnabled() && verifiedCount >= SEO_LOCAL_INDEX_MIN_VERIFIED;
}

export function seoLandingRobots(verifiedCount: number) {
  const indexable = shouldIndexSeoLanding(verifiedCount);
  return {
    noindex: !indexable,
    follow: true as const,
  };
}