"use client";

import { useId, useState } from "react";
import { SectionShell } from "@/components/ui/SectionShell";
import { cn } from "@/lib/ui/cn";
import { JsonLd } from "./JsonLd";
import { Reveal } from "./Reveal";

type Faq = { q: string; a: string };

/** Acordeón accesible (botón + región) con JSON-LD `FAQPage`. */
export function FaqSection({
  items,
  variant = "dark",
  heading = true,
  headingLevel = 2,
}: {
  items: Faq[];
  variant?: "dark" | "light";
  heading?: boolean;
  headingLevel?: 1 | 2;
}) {
  const [open, setOpen] = useState<number | null>(0);
  const base = useId();
  const H = headingLevel === 1 ? "h1" : "h2";
  return (
    <SectionShell variant={variant} id="faq" labelledBy="faq-title">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: items.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />
      <div className="grid gap-12 lg:grid-cols-[0.8fr_1.4fr] lg:gap-20">
        {heading ? (
          <Reveal>
            <p className="mb-3 text-xs tracking-[0.14em] text-[var(--ds-mute)] uppercase">FAQ</p>
            <H id="faq-title" className="font-heading text-headline font-light">
              Preguntas frecuentes
            </H>
          </Reveal>
        ) : (
          <span id="faq-title" className="sr-only">
            Preguntas frecuentes
          </span>
        )}
        <div className={cn(!heading && "lg:col-span-2")}>
          {items.map((f, i) => {
            const isOpen = open === i;
            const bid = `${base}-b-${i}`;
            const pid = `${base}-p-${i}`;
            return (
              <div key={f.q} className="border-b border-[var(--ds-line-strong)]">
                <h3>
                  <button
                    id={bid}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={pid}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="flex w-full items-center justify-between gap-6 py-5 text-left font-heading text-lg font-medium"
                  >
                    {f.q}
                    <span
                      aria-hidden="true"
                      className={cn("text-2xl font-light transition-transform duration-300", isOpen && "rotate-45")}
                    >
                      +
                    </span>
                  </button>
                </h3>
                <div
                  id={pid}
                  role="region"
                  aria-labelledby={bid}
                  className={cn(
                    "grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none",
                    isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                  )}
                >
                  <div className="overflow-hidden">
                    <p className="max-w-2xl pb-6 leading-relaxed text-[var(--ds-mute)]">{f.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </SectionShell>
  );
}
