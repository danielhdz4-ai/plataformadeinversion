"use client";

import useEmblaCarousel from "embla-carousel-react";
import { useCallback, useEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/ui/cn";
import { IconChevronLeft, IconChevronRight } from "./icons";

/**
 * Carrusel Embla con flechas discretas y navegación por teclado
 * (← → con el carrusel enfocado). Cada hijo es una diapositiva.
 */
export function Carousel({
  children,
  label,
  slideClassName = "basis-[85%] sm:basis-1/2 lg:basis-1/3",
  className,
}: {
  children: ReactNode[];
  label: string;
  slideClassName?: string;
  className?: string;
}) {
  const [viewportRef, embla] = useEmblaCarousel({ align: "start", containScroll: "trimSnaps" });
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const sync = useCallback(() => {
    if (!embla) return;
    setCanPrev(embla.canScrollPrev());
    setCanNext(embla.canScrollNext());
  }, [embla]);

  useEffect(() => {
    if (!embla) return;
    sync();
    embla.on("select", sync).on("reInit", sync);
    return () => {
      embla.off("select", sync).off("reInit", sync);
    };
  }, [embla, sync]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      embla?.scrollPrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      embla?.scrollNext();
    }
  };

  return (
    <div
      className={cn("relative", className)}
      role="region"
      aria-roledescription="carrusel"
      aria-label={label}
    >
      <div
        ref={viewportRef}
        className="overflow-hidden"
        tabIndex={0}
        onKeyDown={onKeyDown}
      >
        <div className="-ml-4 flex">
          {children.map((child, i) => (
            <div
              key={i}
              role="group"
              aria-roledescription="diapositiva"
              aria-label={`${i + 1} de ${children.length}`}
              className={cn("min-w-0 shrink-0 grow-0 pl-4", slideClassName)}
            >
              {child}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => embla?.scrollPrev()}
          disabled={!canPrev}
          aria-label="Anterior"
          className="grid size-10 place-items-center rounded-btn border border-[var(--ds-line-strong)] text-[var(--ds-fg)] hover:border-[var(--ds-fg)] disabled:opacity-35"
        >
          <IconChevronLeft />
        </button>
        <button
          type="button"
          onClick={() => embla?.scrollNext()}
          disabled={!canNext}
          aria-label="Siguiente"
          className="grid size-10 place-items-center rounded-btn border border-[var(--ds-line-strong)] text-[var(--ds-fg)] hover:border-[var(--ds-fg)] disabled:opacity-35"
        >
          <IconChevronRight />
        </button>
      </div>
    </div>
  );
}
