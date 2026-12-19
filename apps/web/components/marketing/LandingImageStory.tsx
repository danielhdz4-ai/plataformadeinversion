import Image from "next/image";
import { Reveal } from "@/components/marketing/Reveal";
import { SectionShell } from "@/components/ui/SectionShell";
import { IMAGES, imageSkipVercelOptimizer, type ImageId } from "@/lib/images";

export function LandingImageStory({
  blocks,
}: {
  blocks: {
    title: string;
    paragraphs: string[];
    imageId: ImageId;
    imageRight?: boolean;
  }[];
}) {
  return (
    <>
      {blocks.map((block, i) => {
        const img = IMAGES[block.imageId];
        const imageRight = block.imageRight ?? i % 2 === 1;
        return (
          <SectionShell key={block.title} variant="dark" className="!py-14 md:!py-20">
            <div
              className={`grid items-center gap-10 lg:grid-cols-2 lg:gap-16 ${imageRight ? "" : "[&>*:first-child]:order-2"}`}
            >
              <Reveal>
                <div>
                  <h2 className="font-heading text-headline font-light text-white [text-wrap:balance]">{block.title}</h2>
                  {block.paragraphs.map((p) => (
                    <p key={p.slice(0, 48)} className="mt-4 text-base leading-relaxed text-white/75">
                      {p}
                    </p>
                  ))}
                </div>
              </Reveal>
              <Reveal delay={0.08}>
                <div className="relative aspect-[4/3] overflow-hidden rounded-tile bg-ink-800">
                  <Image
                    src={img.src}
                    alt={img.alt}
                    fill
                    sizes="(min-width: 1024px) 560px, 100vw"
                    unoptimized={imageSkipVercelOptimizer(img.src)}
                    placeholder="blur"
                    blurDataURL={img.blurDataURL}
                    className="object-cover"
                    style={{ objectPosition: img.objectPosition }}
                  />
                </div>
              </Reveal>
            </div>
          </SectionShell>
        );
      })}
    </>
  );
}