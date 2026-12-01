import type { OpportunityCardData } from "@/components/ui/OpportunityCard";
import { Marquee } from "@/components/ui/Marquee";
import { SectionShell } from "@/components/ui/SectionShell";
import { MarketingCard } from "./OpportunityModal";

/** Dos filas de tarjetas compactas en sentidos opuestos. Se oculta sin datos. */
export function OpportunityMarquee({ cards }: { cards: OpportunityCardData[] }) {
  if (cards.length < 4) return null;
  const mid = Math.ceil(cards.length / 2);
  const rowA = cards.slice(0, mid);
  const rowB = cards.slice(mid);
  return (
    <SectionShell variant="dark" bleed className="!py-10 md:!py-14" labelledBy="marquee-title">
      <h2 id="marquee-title" className="sr-only">
        Oportunidades recientes del radar
      </h2>
      <div className="space-y-4">
        <Marquee label="Oportunidades recientes, fila 1" seconds={70}>
          {rowA.map((c) => (
            <MarketingCard key={c.id} data={c} variant="compact" />
          ))}
        </Marquee>
        <Marquee reverse label="Oportunidades recientes, fila 2" seconds={80}>
          {(rowB.length ? rowB : rowA).map((c) => (
            <MarketingCard key={c.id} data={c} variant="compact" />
          ))}
        </Marquee>
      </div>
    </SectionShell>
  );
}
