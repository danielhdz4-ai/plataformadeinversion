"use client";

import { m, useInView } from "motion/react";
import { useRef } from "react";
import { FramedModule } from "@/components/ui/FramedModule";
import { SectionShell } from "@/components/ui/SectionShell";
import type { OpportunityCardData } from "@/components/ui/OpportunityCard";
import { Reveal } from "./Reveal";

type Part = { label: string; points: number };

const COLUMNS = [
  {
    title: "Descuento vs valoración",
    text: "Comparamos el precio pedido con una valoración de referencia construida con precios notariales escriturados. El descuento es la diferencia entre ambos.",
  },
  {
    title: "Renta estimada en escalera",
    text: "Estimamos el alquiler con comparables a 500 m; si no hay suficientes, usamos el €/m² del código postal y, en último caso, el provincial. Indicamos la confianza.",
  },
  {
    title: "Coste real de compra",
    text: "Al precio sumamos el ITP de la comunidad autónoma, notaría, registro y gestoría. La rentabilidad se calcula sobre el coste total, no sobre el precio de anuncio.",
  },
];

function Bars({ parts }: { parts: Part[] }) {
  const ref = useRef<HTMLUListElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -80px 0px" });
  const max = Math.max(...parts.map((p) => Math.abs(p.points)), 1);
  return (
    <ul ref={ref} className="space-y-4">
      {parts.map((p, i) => (
        <li key={p.label}>
          <div className="mb-1.5 flex items-baseline justify-between text-sm">
            <span>{p.label}</span>
            <span className="tnum text-[var(--ds-mute)]">
              {p.points > 0 ? "+" : ""}
              {p.points}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-ink-700">
            <m.div
              className="h-full rounded-full bg-white"
              initial={{ width: 0 }}
              animate={{ width: inView ? `${(Math.abs(p.points) / max) * 100}%` : 0 }}
              transition={{ duration: 1.1, delay: i * 0.12, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ScoreExplained({ example }: { example: OpportunityCardData | undefined }) {
  const parts = example?.scoreParts?.filter((p) => p.points !== 0) ?? [];
  return (
    <SectionShell variant="dark" labelledBy="score-title">
      <Reveal>
        <div className="mb-12 max-w-2xl">
          <p className="mb-3 text-xs tracking-[0.14em] text-[var(--ds-mute)] uppercase">Score explicable</p>
          <h2 id="score-title" className="font-heading text-headline font-light">
            Un número que puedes auditar
          </h2>
          <p className="mt-4 text-[var(--ds-mute)]">
            El score no es una caja negra: cada punto tiene una causa y la ficha te la enseña.
          </p>
        </div>
      </Reveal>

      {parts.length > 0 && example ? (
        <Reveal delay={0.1}>
          <FramedModule
            title={`Ejemplo real · ${example.city ?? "España"}`}
            bodyClassName="grid gap-8 md:grid-cols-[1fr_1.4fr] md:items-center"
          >
            <div>
              <p className="tnum font-heading text-display font-light leading-none text-lime-300">
                {example.score ?? "—"}
              </p>
              <p className="mt-2 text-xs tracking-[0.14em] text-[var(--ds-mute)] uppercase">Score sobre 100</p>
            </div>
            <Bars parts={parts} />
          </FramedModule>
        </Reveal>
      ) : null}

      <div className="mt-14 grid gap-10 border-t border-[var(--ds-line)] pt-12 md:grid-cols-3">
        {COLUMNS.map((c, i) => (
          <Reveal key={c.title} delay={i * 0.1}>
            <h3 className="font-heading text-title font-medium">{c.title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ds-mute)]">{c.text}</p>
          </Reveal>
        ))}
      </div>
    </SectionShell>
  );
}
