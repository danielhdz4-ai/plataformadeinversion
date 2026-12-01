import type { OpportunityCardData } from "@/components/ui/OpportunityCard";
import { FramedModule } from "@/components/ui/FramedModule";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { Pill } from "@/components/ui/Pill";
import type { ServiceItem } from "@/lib/marketing/copy";
import { MarketingCard } from "./OpportunityModal";

function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-2" aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="h-1.5 rounded-full bg-[var(--ds-fg)]/10" style={{ width: `${92 - i * 17}%` }} />
      ))}
    </div>
  );
}

function RadarVisual() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-sm" aria-hidden="true">
      <svg viewBox="0 0 200 200" className="size-full text-[var(--ds-fg)]" fill="none" stroke="currentColor">
        <circle cx="100" cy="100" r="92" strokeOpacity="0.2" />
        <circle cx="100" cy="100" r="64" strokeOpacity="0.2" />
        <circle cx="100" cy="100" r="36" strokeOpacity="0.2" />
        <path d="M100 8v184M8 100h184" strokeOpacity="0.1" />
        <g className="origin-center animate-[spin_7s_linear_infinite] motion-reduce:animate-none" style={{ transformOrigin: "100px 100px" }}>
          <path d="M100 100 100 8A92 92 0 0 1 165 35Z" fill="currentColor" fillOpacity="0.08" stroke="none" />
          <path d="M100 100V8" strokeOpacity="0.7" />
        </g>
        {[
          [138, 52],
          [60, 76],
          [128, 128],
          [76, 140],
          [150, 96],
        ].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <circle cx={x} cy={y} r="7" fill="#0a0a0a" stroke="currentColor" strokeOpacity="0.5" />
            <circle cx={x} cy={y} r="2" fill="#e0fcb9" stroke="none" />
          </g>
        ))}
      </svg>
    </div>
  );
}

export function ServiceVisual({
  visual,
  cards,
}: {
  visual: ServiceItem["visual"];
  cards: OpportunityCardData[];
}) {
  switch (visual) {
    case "showcase":
      return cards.length >= 2 ? (
        <div className="grid grid-cols-2 gap-4">
          {cards.slice(0, 2).map((c) => (
            <MarketingCard key={c.id} data={c} variant="compact" className="!w-full" />
          ))}
        </div>
      ) : (
        <FramedModule title="Escaparate">
          <Skeleton lines={4} />
        </FramedModule>
      );
    case "radar":
      return (
        <FramedModule title="Radar por zona">
          <RadarVisual />
        </FramedModule>
      );
    case "calculator":
      return (
        <FramedModule title="La fórmula, a la vista">
          <p className="font-heading text-lg font-light leading-snug">
            ROI neto = (renta anual × 82 %) ÷ (precio + ITP + notaría, registro y gestoría)
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3 text-xs text-[var(--ds-mute)]">
            <div className="rounded-tile border border-[var(--ds-line)] p-3">Sin apalancamiento<Skeleton lines={2} /></div>
            <div className="rounded-tile border border-[var(--ds-line)] p-3">Con hipoteca<Skeleton lines={2} /></div>
          </div>
        </FramedModule>
      );
    case "rooms":
      return (
        <FramedModule title="Habitaciones" bodyClassName="space-y-4">
          <ImageSlot id="interior-claro" ratio="16/9" sizes="(min-width: 1024px) 480px, 100vw" />
          <div className="flex flex-wrap gap-2">
            <Pill>Habitación 1</Pill>
            <Pill>Habitación 2</Pill>
            <Pill>Habitación 3</Pill>
            <Pill variant="solid">Piso completo</Pill>
          </div>
        </FramedModule>
      );
    case "ai":
      return (
        <FramedModule title="Análisis del anuncio" bodyClassName="space-y-5">
          {["Puntos fuertes", "Señales de cautela", "Qué preguntar al vendedor"].map((t) => (
            <div key={t}>
              <p className="mb-2 text-xs tracking-[0.14em] text-[var(--ds-mute)] uppercase">{t}</p>
              <Skeleton lines={2} />
            </div>
          ))}
        </FramedModule>
      );
    case "alerts":
      return (
        <FramedModule title="Nueva alerta" bodyClassName="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Pill>Zona</Pill>
            <Pill>Precio máximo</Pill>
            <Pill>Descuento mínimo</Pill>
          </div>
          <div className="rounded-tile border border-[var(--ds-line)] p-4">
            <p className="mb-3 text-xs text-[var(--ds-mute)]">Aviso por email</p>
            <Skeleton lines={3} />
          </div>
        </FramedModule>
      );
    case "notary":
      return (
        <FramedModule title="Valoración de referencia" bodyClassName="divide-y divide-[var(--ds-line)]">
          {[
            ["Notariado", "Precios escriturados"],
            ["Catastro", "Superficie y uso"],
            ["INE", "Demografía y renta"],
          ].map(([a, b]) => (
            <div key={a} className="flex items-center justify-between py-3 text-sm">
              <span>{a}</span>
              <span className="text-[var(--ds-mute)]">{b}</span>
            </div>
          ))}
        </FramedModule>
      );
  }
}
