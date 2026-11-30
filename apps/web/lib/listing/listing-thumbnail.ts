import { listingFallbackImage } from "@/lib/images";

/** URL de miniatura lista para `<img src>` (vía proxy same-origin). */
export function proxiedListingImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/")) return trimmed;
  let normalized = trimmed;
  if (normalized.startsWith("http://")) {
    normalized = `https://${normalized.slice("http://".length)}`;
  }
  if (/^https?:\/\//i.test(normalized)) {
    return `/api/image-proxy?u=${encodeURIComponent(normalized)}`;
  }
  return normalized;
}

/** Siempre devuelve una URL mostrable (proxy o foto genérica determinista). */
export function listingThumbnailSrc(
  url: string | null | undefined,
  listingId: string
): string {
  return proxiedListingImageUrl(url) ?? listingFallbackImage(listingId).src;
}