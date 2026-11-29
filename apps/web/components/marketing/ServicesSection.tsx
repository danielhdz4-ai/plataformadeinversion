import Link from "next/link";
import { Button } from "@/components/ui/Button";
import type { OpportunityCardData } from "@/components/ui/OpportunityCard";
import { SectionShell } from "@/components/ui/SectionShell";
import { SERVICES } from "@/lib/marketing/copy";
import { Reveal } from "./Reveal";
import { ServiceVisual } from "./ServiceVisual";

export function ServicesSection({
  cards,
  limit = 6,
  heading = true,
}: {
  cards: OpportunityCardData[];
  limit?: number;
  heading?: boolean;
}) {
  const items = SERVICES.slice(0, limit);
  return (
    <SectionShell variant="light" id="servicios" labelledBy="services-title">
      {heading ? (
        <Reveal>
          <div className="mb-16 max-w-2xl">
            <p className="mb-3 text-xs tracking-[0.14em] text-[var(--ds-mute)] uppercase">Servicios</p>
            <h2 id="services-title" className="font-heading text-headline font-light">
              Descubre nuestras soluciones
            </h2>
          </div>
        </Reveal>
      ) : null}
      <div className="space-y-20 md:space-y-28">
        {items.map((s, i) => (
          <div
            key={s.slug}
            className="grid items-center gap-10 border-t border-[var(--ds-line-strong)] pt-12 lg:grid-cols-2 lg:gap-20"
          >
            <Reveal className={i % 2 ? "lg:order-2" : undefined}>
              <p className="mb-4 text-xs tracking-[0.14em] text-[var(--ds-mute)] uppercase">{s.kicker}</p>
              <h3 className="font-heading text-title font-medium">
                <Link href={`/servicios/${s.slug}`} className="hover:underline underline-offset-4">
                  {s.title}
                </Link>
              </h3>
              <p className="mt-4 max-w-md text-[var(--ds-mute)]">{s.summary}</p>
              <ul className="mt-6 grid max-w-md grid-cols-2 gap-4 border-y border-[var(--ds-line-strong)] py-4">
                {s.facts.map((f) => (
                  <li key={f} className="text-sm font-medium">
                    {f}
                  </li>
                ))}
              </ul>
              <Button href="/registro" className="mt-7">
                Empiezo ahora
              </Button>
            </Reveal>
            <Reveal delay={0.1} className={i % 2 ? "lg:order-1" : undefined}>
              <ServiceVisual visual={s.visual} cards={cards.slice((i * 2) % Math.max(cards.length, 1))} />
            </Reveal>
          </div>
        ))}
      </div>
    </SectionShell>
  );
}
