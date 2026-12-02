/** Versión activa del motor en sombra / preview. */
export const ACTIVE_ENGINE_VERSION = "v2-shadow-0.4.0";

export function isEngineV2Preview(): boolean {
  return (
    process.env.ENGINE_V2_PREVIEW === "1" ||
    process.env.ENGINE_V2_PREVIEW === "true" ||
    process.env.NEXT_PUBLIC_ENGINE_V2_PREVIEW === "1"
  );
}