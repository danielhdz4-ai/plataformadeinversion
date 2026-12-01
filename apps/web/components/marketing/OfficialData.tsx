import Link from "next/link";
import { SectionShell } from "@/components/ui/SectionShell";
import { OFFICIAL_SOURCES } from "@/lib/marketing/copy";
import { Reveal } from "./Reveal";

export function OfficialData() {
  return (
    <SectionShell variant="dark" labelledBy="official-title">
      <Reveal>
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="mb-3 text-xs tracking-[0.14em] text-[var(--ds-mute)] uppercase">Datos oficiales</p>
            <h2 id="official-title" className="font-heading text-headline font-light">
              Cada cifra, contrastada con fuentes oficiales
            </h2>
          </div>
          <Link href="/fuentes-de-datos" className="text-sm text-white underline decoration-lime-300 underline-offset-8">
            Cómo usamos cada fuente ›
          </Link>
        </div>
      </Reveal>
      <div className="grid border-y border-[var(--ds-line)] md:grid-cols-3 md:divide-x md:divide-[var(--ds-line)]">
        {OFFICIAL_SOURCES.map((s, i) => (
          <Reveal key={s.name} delay={i * 0.1} className="py-8 md:px-8 md:first:pl-0 md:last:pr-0">
            <h3 className="font-heading text-title font-light">{s.name}</h3>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ds-mute)]">{s.text}</p>
          </Reveal>
        ))}
      </div>
    </SectionShell>
  );
}
