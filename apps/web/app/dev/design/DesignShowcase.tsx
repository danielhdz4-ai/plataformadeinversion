"use client";

import { useState } from "react";
import {
  Button,
  Carousel,
  DataTable,
  FramedModule,
  ImageSlot,
  Marquee,
  Modal,
  OpportunityCard,
  Pill,
  ScoreBadge,
  StatNumber,
  type OpportunityCardData,
} from "@/components/ui";
import { IconChart } from "@/components/ui/icons";

const SAMPLES: OpportunityCardData[] = [
  {
    id: "muestra-1",
    href: "/dev/design",
    city: "Valencia",
    photoUrl: "/img/interior-claro.webp",
    title: "Piso reformable de muestra",
    price: 98000,
    valuation: 119500,
    discountPct: 18,
    roiNet: 7.3,
    score: 82,
    sqm: 78,
    bedrooms: 3,
    bathrooms: 1,
    daysAgo: 2,
  },
  {
    id: "muestra-2",
    href: "/dev/design",
    city: "Zaragoza",
    photoUrl: "/img/interior-calido.webp",
    price: 72500,
    valuation: 81000,
    discountPct: 10,
    roiNet: 5.6,
    score: 55,
    sqm: 64,
    bedrooms: 2,
    bathrooms: 1,
    daysAgo: 5,
  },
  {
    id: "muestra-3",
    href: "/dev/design",
    city: "Jaén",
    photoUrl: null,
    price: 41000,
    valuation: null,
    discountPct: null,
    roiNet: null,
    score: 28,
    sqm: 52,
    bedrooms: null,
    bathrooms: null,
    daysAgo: 0,
  },
];

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-14">
      <h3 className="mb-5 text-xs tracking-[0.14em] text-[var(--ds-mute)] uppercase">{title}</h3>
      {children}
    </div>
  );
}

export function DesignShowcase() {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <Block title="Botones">
        <div className="flex flex-wrap gap-3">
          <Button variant="primary">Empieza gratis</Button>
          <Button variant="secondary" arrow>
            Ver oportunidades
          </Button>
          <Button variant="ghost">Iniciar sesión</Button>
          <Button variant="primary" size="sm" href="/dev/design">
            Enlace
          </Button>
          <Button variant="secondary" disabled>
            Desactivado
          </Button>
        </div>
      </Block>

      <Block title="Pills y score">
        <div className="flex flex-wrap items-center gap-3">
          <Pill>Madrid</Pill>
          <Pill variant="solid">Banco</Pill>
          <Pill variant="lime">Nueva</Pill>
          <div className="rounded-tile bg-ink-700 p-3">
            <div className="flex gap-3">
              <ScoreBadge score={82} />
              <ScoreBadge score={55} />
              <ScoreBadge score={22} />
              <ScoreBadge score={82} size="sm" />
            </div>
          </div>
        </div>
      </Block>

      <Block title="StatNumber y DataTable">
        <div className="grid gap-10 md:grid-cols-2">
          <div className="grid grid-cols-2 gap-8">
            <StatNumber value="7,3 %" label="ROI neto" highlight />
            <StatNumber value="−18 %" label="vs valoración" />
            <StatNumber value="−120 €" label="Flujo mensual" negative />
            <StatNumber value={null} label="Sin dato (se oculta)" />
          </div>
          <DataTable
            caption="Ejemplo de tabla de datos"
            rows={[
              { label: "Precio", value: "98.000 €", strong: true },
              { label: "Valoración", value: "119.500 €" },
              { label: "Descuento", value: "−18 %" },
              { label: "Flujo de caja", value: "−120 €/mes", negative: true },
            ]}
          />
        </div>
      </Block>

      <Block title="FramedModule">
        <div className="grid gap-8 md:grid-cols-2">
          <FramedModule title="Análisis de la zona" icon={<IconChart size={16} />}>
            <DataTable
              rows={[
                { label: "€/m² mediano", value: "1.640 €" },
                { label: "ROI neto mediano", value: "5,9 %" },
              ]}
            />
          </FramedModule>
          <FramedModule title="Plan destacado" accent>
            <p className="text-sm text-[var(--ds-mute)]">Marco con borde de acento.</p>
          </FramedModule>
        </div>
      </Block>

      <Block title="OpportunityCard · default, sin foto y sin datos opcionales">
        <div className="grid gap-5 md:grid-cols-3">
          {SAMPLES.map((s) => (
            <OpportunityCard key={s.id} data={s} onSelect={() => setOpen(true)} />
          ))}
        </div>
      </Block>

      <Block title="OpportunityCard · featured">
        <OpportunityCard data={SAMPLES[0]} variant="featured" onSelect={() => setOpen(true)} />
      </Block>

      <Block title="Carousel (Embla, flechas del teclado con foco)">
        <Carousel label="Oportunidades de muestra">
          {[...SAMPLES, ...SAMPLES].map((s, i) => (
            <OpportunityCard key={`${s.id}-${i}`} data={s} />
          ))}
        </Carousel>
      </Block>

      <Block title="Marquee (CSS puro, pausa al hover)">
        <div className="space-y-4">
          <Marquee label="Oportunidades de muestra" seconds={50}>
            {SAMPLES.map((s) => (
              <OpportunityCard key={s.id} data={s} variant="compact" />
            ))}
          </Marquee>
          <Marquee reverse seconds={55}>
            {SAMPLES.map((s) => (
              <OpportunityCard key={s.id} data={s} variant="compact" />
            ))}
          </Marquee>
        </div>
      </Block>

      <Block title="ImageSlot">
        <div className="grid gap-5 md:grid-cols-3">
          <ImageSlot id="fachada-beige" ratio="4/5" sizes="(min-width: 768px) 33vw, 100vw" bordered />
          <ImageSlot id="bloques-arbolado" ratio="16/9" sizes="(min-width: 768px) 33vw, 100vw" bordered />
          <ImageSlot id="skyline-tejados" ratio="21/9" overlay={55} sizes="(min-width: 768px) 33vw, 100vw" />
        </div>
      </Block>

      <Block title="Modal">
        <Button variant="secondary" onClick={() => setOpen(true)}>
          Abrir modal
        </Button>
      </Block>

      <Modal open={open} onClose={() => setOpen(false)} title="Oportunidad de muestra">
        <DataTable
          rows={[
            { label: "Precio", value: "98.000 €", strong: true },
            { label: "Valoración", value: "119.500 €" },
            { label: "ROI neto", value: "7,3 %" },
          ]}
        />
        <div className="mt-6 flex gap-3">
          <Button onClick={() => setOpen(false)}>Crear cuenta gratis</Button>
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Cerrar
          </Button>
        </div>
      </Modal>
    </div>
  );
}
