"use client";

import { useCallback, useId, useRef } from "react";
import { OpportunityCard, type OpportunityCardData } from "@/components/ui/OpportunityCard";
import { cn } from "@/lib/ui/cn";

export function OpportunityCarousel({
  title,
  cards,
  id: idProp,
  className,
}: {
  title: string;
  cards: OpportunityCardData[];
  id?: string;
  className?: string;
}) {
  const autoId = useId();
  const regionId = idProp ?? autoId;
  const scroller = useRef<HTMLDivElement>(null);

  const scroll = useCallback((dir: -1 | 1) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(280, el.clientWidth * 0.85), behavior: "smooth" });
  }, []);

  if (!cards.length) return null;

  return (
    <section aria-labelledby={regionId} className={cn("ds ds-dark py-14 sm:py-18", className)}>
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2 id={regionId} className="font-heading text-h2 font-light text-white">
            {title}
          </h2>
          <div className="flex gap-2">
            <button
              type="button"
              className="rounded-btn border border-white/20 px-3 py-2 text-sm text-white/80 hover:bg-white/10"
              onClick={() => scroll(-1)}
              aria-label="Desplazar carrusel hacia la izquierda"
            >
              ←
            </button>
            <button
              type="button"
              className="rounded-btn border border-white/20 px-3 py-2 text-sm text-white/80 hover:bg-white/10"
              onClick={() => scroll(1)}
              aria-label="Desplazar carrusel hacia la derecha"
            >
              →
            </button>
          </div>
        </div>
        <div
          ref={scroller}
          tabIndex={0}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-lime-300/60 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="list"
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") scroll(-1);
            if (e.key === "ArrowRight") scroll(1);
          }}
        >
          {cards.map((card, i) => (
            <div key={card.id} role="listitem" className="w-[min(100%,288px)] shrink-0 snap-start sm:w-[300px]">
              <OpportunityCard data={card} variant="default" priority={i < 4} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}