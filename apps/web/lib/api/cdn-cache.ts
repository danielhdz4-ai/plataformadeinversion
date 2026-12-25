import type { NextRequest } from "next/server";

/**
 * CDN Vercel: `public, s-maxage` solo sin cookie Supabase (visitantes).
 * Con sesión: `private, s-maxage` + `Vary: Cookie` para no mezclar Free y Plus en edge.
 */

export const CDN_PUBLIC_SHORT =
  "public, s-maxage=90, stale-while-revalidate=300";
export const CDN_PUBLIC_MEDIUM =
  "public, s-maxage=120, stale-while-revalidate=600";
export const CDN_PUBLIC_COUNT =
  "public, s-maxage=60, stale-while-revalidate=180";

export const CDN_SESSION_PRIVATE =
  "private, s-maxage=90, stale-while-revalidate=300";

/** Plan de pago: sin caché compartida (URLs completas). */
export const CDN_PAID_PRIVATE =
  "private, max-age=0, stale-while-revalidate=60";

export function hasSupabaseSessionCookie(req: NextRequest): boolean {
  return req.cookies.getAll().some((c) => /^sb-.+-auth-token/i.test(c.name));
}

export function cacheControlForCatalogFeed(
  req: NextRequest,
  canViewSourcePortal: boolean
): string {
  if (canViewSourcePortal) return CDN_PAID_PRIVATE;
  if (hasSupabaseSessionCookie(req)) return CDN_SESSION_PRIVATE;
  return CDN_PUBLIC_MEDIUM;
}

export function applyCdnCacheHeaders(
  res: Response,
  cacheControl: string,
  opts?: { varyCookie?: boolean }
): void {
  res.headers.set("Cache-Control", cacheControl);
  if (opts?.varyCookie || cacheControl.startsWith("private, s-maxage")) {
    res.headers.append("Vary", "Cookie");
  }
}