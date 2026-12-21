import Image from "next/image";
import { FramedModule } from "@/components/ui/FramedModule";
import { imageSkipVercelOptimizer } from "@/lib/images";

export function ProductShot({
  src,
  alt,
  caption,
  priority,
}: {
  src: string;
  alt: string;
  caption?: string;
  priority?: boolean;
}) {
  return (
    <figure className="mx-auto max-w-3xl">
      <FramedModule title="" className="overflow-hidden bg-ink-900 p-2 sm:p-3">
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-ink-800">
          <Image
            src={src}
            alt={alt}
            fill
            sizes="(max-width: 768px) 100vw, 720px"
            priority={priority}
            unoptimized={imageSkipVercelOptimizer(src)}
            className="object-cover object-top"
          />
        </div>
      </FramedModule>
      {caption ? (
        <figcaption className="mt-3 text-center text-sm text-[var(--ds-mute)]">{caption}</figcaption>
      ) : null}
    </figure>
  );
}