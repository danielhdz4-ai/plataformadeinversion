"use client";

import { m } from "motion/react";
import type { OpportunityCardData } from "@/components/ui/OpportunityCard";
import { AnimatedCounter } from "./AnimatedCounter";
import { MarketingCard } from "./OpportunityModal";

const POSITIONS = [
  "lg:left-0 lg:top-0 lg:w-[16.5rem]",
  "lg:right-0 lg:top-[11rem] lg:w-[16.5rem]",
  "lg:left-[1rem] lg:top-[24rem] lg:w-[16.5rem]",
];

/** Composición de tarjetas reales flotando sobre un patrón de puntos. */
export function HeroCards({
  cards,
  listingsCount,
}: {
  cards: OpportunityCardData[];
  listingsCount: number | null;
}) {
  return (
    <div className="relative">
      {cards.length > 0 ? (
        <div className="relative flex flex-col gap-5 lg:block lg:h-[43rem]">
          {cards.map((c, i) => (
            <m.div
              key={c.id}
              className={`relative lg:absolute ${POSITIONS[i] ?? ""} ${i > 0 ? "hidden sm:block" : ""}`}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.3 + i * 0.15, ease: [0.22, 1, 0.36, 1] }}
            >
              <m.div
                animate={{ y: [0, i % 2 ? 10 : -10, 0] }}
                transition={{ duration: 6 + i * 1.3, repeat: Infinity, ease: "easeInOut" }}
              >
                <MarketingCard data={c} priority className="shadow-lift" />
              </m.div>
            </m.div>
          ))}
        </div>
      ) : null}
      {listingsCount ? (
        <div className="mt-8 flex items-center gap-3 text-sm text-white/75 lg:absolute lg:bottom-0 lg:right-0 lg:mt-0">
          <span aria-hidden="true" className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-lime-300/60 motion-reduce:hidden" />
            <span className="relative inline-flex size-2 rounded-full bg-lime-300" />
          </span>
          <span>
            <AnimatedCounter value={listingsCount} className="tnum font-heading text-xl font-medium text-white" />{" "}
            anuncios con análisis de motor
          </span>
        </div>
      ) : null}
    </div>
  );
}
