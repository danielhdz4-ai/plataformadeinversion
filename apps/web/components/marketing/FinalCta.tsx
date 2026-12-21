import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { IMAGES } from "@/lib/images";
import { Reveal } from "./Reveal";

export function FinalCta({
  title = "Empieza a invertir con datos hoy mismo",
  text = "Crea tu cuenta gratis y descubre las oportunidades del radar. Sin tarjeta, sin permanencia.",
}: {
  title?: string;
  text?: string;
}) {
  const img = IMAGES["skyline-tejados"];
  return (
    <section aria-labelledby="cta-title" className="ds ds-dark relative isolate overflow-hidden py-28 md:py-40">
      <Image
        src={img.src}
        alt=""
        fill
        unoptimized
        sizes="100vw"
        placeholder="blur"
        blurDataURL={img.blurDataURL}
        className="-z-10 object-cover"
        style={{ objectPosition: img.objectPosition }}
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-black/60" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
      <div className="mx-auto max-w-[1280px] px-5 text-center sm:px-8">
        <Reveal>
          <h2 id="cta-title" className="mx-auto max-w-3xl font-heading text-headline font-light text-white">
            {title}
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-white/80">{text}</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Button href="/registro" size="lg">
              Empieza gratis
            </Button>
            <Button href="/precios" size="lg" variant="secondary" arrow>
              Ver planes
            </Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
