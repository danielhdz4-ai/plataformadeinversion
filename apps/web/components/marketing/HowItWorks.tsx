import { SectionShell } from "@/components/ui/SectionShell";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { Pill } from "@/components/ui/Pill";
import { STEPS } from "@/lib/marketing/copy";
import { Reveal } from "./Reveal";

function MockSearch() {
  return (
    <div className="rounded-tile border border-[var(--ds-line-strong)] bg-[var(--ds-surface)] p-4" aria-hidden="true">
      <div className="mb-3 flex items-center gap-2 rounded-btn border border-[var(--ds-line-strong)] px-3 py-2 text-xs text-[var(--ds-mute)]">
        <span className="size-1.5 rounded-full bg-ink-950" /> Código postal, municipio o provincia
      </div>
      <div className="flex flex-wrap gap-2">
        <Pill variant="solid">Todo el país</Pill>
        <Pill>Hasta 100.000 €</Pill>
        <Pill>Mayores descuentos</Pill>
      </div>
      <svg viewBox="0 0 200 90" className="mt-4 h-24 w-full text-[var(--ds-fg)]" fill="none" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.35">
        <circle cx="100" cy="45" r="14" />
        <circle cx="100" cy="45" r="28" />
        <circle cx="100" cy="45" r="42" />
        <path d="M100 45 150 18" strokeOpacity="0.8" />
        <circle cx="150" cy="18" r="3" fill="currentColor" stroke="none" />
        <circle cx="62" cy="62" r="2.4" fill="currentColor" stroke="none" />
        <circle cx="128" cy="68" r="2.4" fill="currentColor" stroke="none" />
      </svg>
    </div>
  );
}

function MockScore() {
  const bars = [
    { w: "82%", l: "Descuento vs valoración" },
    { w: "64%", l: "Rentabilidad estimada" },
    { w: "46%", l: "Precio vs código postal" },
    { w: "30%", l: "Frescura del anuncio" },
  ];
  return (
    <div className="rounded-tile border border-[var(--ds-line-strong)] bg-[var(--ds-surface)] p-4" aria-hidden="true">
      <div className="mb-4 flex items-center justify-between text-xs text-[var(--ds-mute)]">
        <span>Desglose del score</span>
        <span className="rounded-full bg-ink-950 px-2.5 py-1 text-white">
          <span className="mr-1 inline-block size-1.5 rounded-full bg-lime-300" />
          Score
        </span>
      </div>
      <div className="space-y-3">
        {bars.map((b) => (
          <div key={b.l}>
            <div className="mb-1 text-[11px] text-[var(--ds-mute)]">{b.l}</div>
            <div className="h-1.5 rounded-full bg-black/10">
              <div className="h-full rounded-full bg-ink-950" style={{ width: b.w }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HowItWorks() {
  return (
    <SectionShell variant="light" id="como-funciona" labelledBy="how-title">
      <Reveal>
        <div className="mb-14 max-w-2xl">
          <p className="mb-3 text-xs tracking-[0.14em] text-[var(--ds-mute)] uppercase">Cómo funciona</p>
          <h2 id="how-title" className="font-heading text-headline font-light">
            De la búsqueda a la decisión, en tres pasos
          </h2>
        </div>
      </Reveal>
      <ol className="grid gap-10 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <Reveal as="li" key={s.n} delay={i * 0.12}>
            <div className="mb-5 flex items-center gap-3 text-xs tracking-[0.14em] text-[var(--ds-mute)] uppercase">
              <span>Paso {s.n}</span>
              <span aria-hidden="true" className="h-px flex-1 bg-[var(--ds-line-strong)]" />
            </div>
            <div className="mb-6">
              {i === 0 ? <MockSearch /> : null}
              {i === 1 ? <MockScore /> : null}
              {i === 2 ? <ImageSlot id="interior-claro" ratio="16/9" bordered sizes="(min-width: 768px) 33vw, 100vw" /> : null}
            </div>
            <h3 className="font-heading text-title font-medium">{s.title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ds-mute)]">{s.text}</p>
          </Reveal>
        ))}
      </ol>
    </SectionShell>
  );
}
