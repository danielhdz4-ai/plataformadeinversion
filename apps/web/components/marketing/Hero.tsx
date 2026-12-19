import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { IMAGES } from "@/lib/images";
import { HERO_BULLETS, HERO_VARIANTS } from "@/lib/marketing/copy";
import type { OpportunityCardData } from "@/components/ui/OpportunityCard";
import { Disclaimer } from "./Disclaimer";
import { HeroCards } from "./HeroCards";
import { Reveal } from "./Reveal";

export function Hero({
  cards,
  listingsCount,
  variant = "a",
}: {
  cards: OpportunityCardData[];
  listingsCount: number | null;
  variant?: keyof typeof HERO_VARIANTS;
}) {
  const copy = HERO_VARIANTS[variant];
  const img = IMAGES["torre-oscura"];
  return (
    <section
      aria-labelledby="hero-title"
      className="ds ds-dark relative isolate overflow-hidden pb-20 pt-32 sm:pt-40 lg:pb-28"
    >
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <Image
          src={img.src}
          alt=""
          fill
          priority
          unoptimized
          sizes="100vw"
          placeholder="blur"
          blurDataURL={img.blurDataURL}
          className="object-cover"
          style={{ objectPosition: "50% 40%" }}
        />
        <div className="absolute inset-0 bg-ink-950/[0.78]" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink-950 to-transparent" />
        <div className="ds-dots absolute inset-0 opacity-60" />
      </div>

      <div className="mx-auto grid w-full max-w-[1280px] items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <Reveal y={16}>
            <p className="mb-6 text-xs tracking-[0.14em] text-white/60 uppercase">
              Radar de inversión inmobiliaria · España
            </p>
          </Reveal>
          <Reveal delay={0.05}>
            <h1
              id="hero-title"
              className="font-heading text-display font-light text-white [text-wrap:balance]"
            >
              {copy.title}
            </h1>
          </Reveal>
          <Reveal delay={0.12}>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">{copy.subtitle}</p>
          </Reveal>
          <Reveal delay={0.18}>
            <ul className="mt-8 grid max-w-xl gap-3 text-sm text-white/80">
              {HERO_BULLETS.map((b) => (
                <li key={b.lead} className="flex gap-3 leading-relaxed">
                  <span aria-hidden="true" className="mt-2.5 h-px w-4 shrink-0 bg-lime-300" />
                  <span>
                    <strong className="font-semibold text-lime-300">{b.lead}</strong> {b.rest}
                  </span>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.24}>
            <div className="mt-10 flex flex-wrap gap-3">
              <Button href="/registro" size="lg">
                Empieza gratis
              </Button>
              <Button href="/oportunidades" size="lg" variant="secondary" arrow>
                Ver oportunidades
              </Button>
            </div>
            <Disclaimer short className="mt-6 max-w-md !text-white/50" />
          </Reveal>
        </div>

        <HeroCards cards={cards.slice(0, 3)} listingsCount={listingsCount} />
      </div>
    </section>
  );
}
