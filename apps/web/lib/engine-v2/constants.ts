/** Versión activa del motor en sombra / preview. */
export const ACTIVE_ENGINE_VERSION = "v2-shadow-0.4.0";

export function isEngineV2Preview(): boolean {
  return (
    process.env.ENGINE_V2_PREVIEW === "1" ||
    process.env.ENGINE_V2_PREVIEW === "true" ||
    process.env.NEXT_PUBLIC_ENGINE_V2_PREVIEW === "1"
  );
}

/** Motor v2 alimenta feed y fichas (producción). */
export function isEngineV2Active(): boolean {
  return (
    isEngineV2Preview() ||
    process.env.ENGINE_V2 === "1" ||
    process.env.ENGINE_V2 === "true" ||
    process.env.ENGINE_V2_ACTIVE === "1" ||
    process.env.ENGINE_V2_ACTIVE === "true" ||
    process.env.NEXT_PUBLIC_ENGINE_V2_ACTIVE === "1" ||
    process.env.NEXT_PUBLIC_ENGINE_V2 === "1"
  );
}