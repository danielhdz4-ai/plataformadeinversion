/** Versión activa del motor en sombra / preview. */
export const ACTIVE_ENGINE_VERSION = "v2-shadow-0.4.2";

export function isEngineV2Preview(): boolean {
  return (
    process.env.ENGINE_V2_PREVIEW === "1" ||
    process.env.ENGINE_V2_PREVIEW === "true" ||
    process.env.NEXT_PUBLIC_ENGINE_V2_PREVIEW === "1"
  );
}

/** Motor v2 alimenta feed y fichas (producción). */
export function isEngineV2Active(): boolean {
  if (process.env.ENGINE_V2_ACTIVE === "0" || process.env.ENGINE_V2_ACTIVE === "false") {
    return false;
  }
  if (
    isEngineV2Preview() ||
    process.env.ENGINE_V2_ACTIVE === "1" ||
    process.env.ENGINE_V2_ACTIVE === "true" ||
    process.env.NEXT_PUBLIC_ENGINE_V2_ACTIVE === "1"
  ) {
    return true;
  }
  return process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production";
}