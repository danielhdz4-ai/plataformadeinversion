"use client";

import { InlineProgress } from "@/components/ui/AnalysisProgress";

function CarouselCardSkeleton({ delayMs }: { delayMs: number }) {
  return (
    <div
      className="w-[272px] shrink-0 overflow-hidden rounded-2xl border border-line bg-surface brasa-rise"
      style={{ animationDelay: `${delayMs}ms` }}
    >
      <div className="shimmer aspect-[5/4] w-full bg-deep" />
      <div className="space-y-2.5 p-4">
        <div className="shimmer h-3.5 w-[90%] rounded bg-deep" />
        <div className="shimmer h-3 w-1/2 rounded bg-deep" />
        <div className="shimmer h-7 w-2/5 rounded bg-deep" />
        <div className="grid grid-cols-2 gap-2">
          <div className="shimmer h-9 rounded-lg bg-deep" />
          <div className="shimmer h-9 rounded-lg bg-deep" />
        </div>
      </div>
    </div>
  );
}

function CarouselSkeleton({ title, hint }: { title: string; hint: string }) {
  return (
    <section className="brasa-rise">
      <div className="mb-3">
        <h2 className="text-lg font-bold tracking-tight text-ink">{title}</h2>
        <p className="mt-0.5 text-xs text-ink-muted">{hint}</p>
      </div>
      <div className="brasa-scroller flex gap-4 pb-1">
        {Array.from({ length: 4 }).map((_, i) => (
          <CarouselCardSkeleton key={i} delayMs={i * 55} />
        ))}
      </div>
    </section>
  );
}

/** Misma señal de carga que Oportunidades: radar + mensajes + reloj y carruseles esqueleto. */
export function InicioFeedLoading() {
  return (
  <div className="space-y-8">
      <InlineProgress
        messages={[
          "Escaneando el catálogo nacional…",
          "Ordenando por score y rentabilidad…",
          "Preparando las mejores oportunidades…",
        ]}
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="brasa-card p-4">
            <div className="shimmer h-2.5 w-24 rounded bg-deep" />
            <div className="shimmer mt-3 h-8 w-20 rounded bg-deep" />
          </div>
        ))}
      </div>
      <CarouselSkeleton
        title="Mejores oportunidades verificadas"
        hint="Score ≥ 60, descuento verificado y datos completos."
      />
      <CarouselSkeleton title="Top 5 por score" hint="Los que mejor puntúan en descuento, rentabilidad y frescura." />
      <CarouselSkeleton title="Top 3 del radar" hint="Lo que un inversor debería mirar hoy." />
    </div>
  );
}