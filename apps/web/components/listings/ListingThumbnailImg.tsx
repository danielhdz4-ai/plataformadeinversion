"use client";

import { listingFallbackImage } from "@/lib/images";
import { listingThumbnailSrc, proxiedListingImageUrl } from "@/lib/listing/listing-thumbnail";
import { useEffect, useState } from "react";

type Props = {
  listingId: string;
  thumbnailUrl?: string | null;
  alt?: string;
  className?: string;
};

/** Miniatura con proxy, reintento y foto de reserva si el CDN falla. */
export function ListingThumbnailImg({ listingId, thumbnailUrl, alt = "", className }: Props) {
  const primary = proxiedListingImageUrl(thumbnailUrl);
  const fallback = listingFallbackImage(listingId).src;
  const [src, setSrc] = useState(() => listingThumbnailSrc(thumbnailUrl, listingId));
  const [stage, setStage] = useState<"primary" | "direct" | "fallback">(primary ? "primary" : "fallback");

  useEffect(() => {
    const p = proxiedListingImageUrl(thumbnailUrl);
    setStage(p ? "primary" : "fallback");
    setSrc(listingThumbnailSrc(thumbnailUrl, listingId));
  }, [listingId, thumbnailUrl]);

  const onError = () => {
    if (stage === "primary" && thumbnailUrl?.startsWith("http")) {
      setStage("direct");
      setSrc(thumbnailUrl.replace(/^http:\/\//i, "https://"));
      return;
    }
    if (stage !== "fallback") {
      setStage("fallback");
      setSrc(fallback);
    }
  };

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={className}
      referrerPolicy="no-referrer"
      decoding="async"
      loading="lazy"
      onError={onError}
    />
  );
}