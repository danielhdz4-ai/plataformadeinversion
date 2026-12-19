import Image from "next/image";
import { IMAGES, imageSkipVercelOptimizer, type ImageId } from "@/lib/images";
import { cn } from "@/lib/ui/cn";

export type ImageSlotRatio = "1/1" | "4/3" | "3/4" | "4/5" | "16/9" | "21/9";

const RATIO_CLASS: Record<ImageSlotRatio, string> = {
  "1/1": "aspect-square",
  "4/3": "aspect-[4/3]",
  "3/4": "aspect-[3/4]",
  "4/5": "aspect-[4/5]",
  "16/9": "aspect-video",
  "21/9": "aspect-[21/9]",
};

/**
 * Imagen de ambiente del registro `lib/images.ts`. Solo la imagen del hero
 * debe llevar `priority`. `overlay` oscurece (40–60 %) con degradado inferior.
 */
export function ImageSlot({
  id,
  ratio = "16/9",
  priority = false,
  overlay,
  sizes = "(min-width: 1024px) 50vw, 100vw",
  position,
  className,
  rounded = true,
  bordered = false,
}: {
  id: ImageId;
  ratio?: ImageSlotRatio;
  priority?: boolean;
  /** 0–100: porcentaje de oscurecimiento. */
  overlay?: number;
  sizes?: string;
  position?: string;
  className?: string;
  rounded?: boolean;
  bordered?: boolean;
}) {
  const img = IMAGES[id];
  return (
    <div
      className={cn(
        "relative w-full overflow-hidden",
        RATIO_CLASS[ratio],
        rounded && "rounded-tile",
        bordered && "border border-[var(--ds-line)]",
        className
      )}
    >
      <Image
        src={img.src}
        alt={img.alt}
        fill
        sizes={sizes}
        priority={priority}
        unoptimized={imageSkipVercelOptimizer(img.src)}
        placeholder="blur"
        blurDataURL={img.blurDataURL}
        style={{ objectFit: "cover", objectPosition: position ?? img.objectPosition }}
      />
      {overlay ? (
        <>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-black"
            style={{ opacity: Math.min(Math.max(overlay, 0), 100) / 100 }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent"
          />
        </>
      ) : null}
    </div>
  );
}
