import type { OpportunityCardData } from "@/components/ui/OpportunityCard";
import { HeroCards } from "@/components/marketing/HeroCards";

/** Tres tarjetas escalonadas del hero (misma pieza que la home). */
export function HeroFloatingCards({
  cards,
  listingsCount = null,
}: {
  cards: OpportunityCardData[];
  listingsCount?: number | null;
}) {
  return <HeroCards cards={cards.slice(0, 3)} listingsCount={listingsCount} />;
}