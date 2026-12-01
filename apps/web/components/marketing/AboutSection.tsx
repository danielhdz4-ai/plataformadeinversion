import { Button } from "@/components/ui/Button";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { SectionShell } from "@/components/ui/SectionShell";
import { Reveal } from "./Reveal";

export function AboutSection() {
  return (
    <SectionShell variant="light" labelledBy="about-title">
      <div className="grid items-center gap-12 lg:grid-cols-[0.8fr_1fr] lg:gap-20">
        <Reveal>
          <ImageSlot id="reunion-1" ratio="4/5" bordered sizes="(min-width: 1024px) 40vw, 100vw" />
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mb-3 text-xs tracking-[0.14em] text-[var(--ds-mute)] uppercase">Quiénes estamos detrás</p>
          <h2 id="about-title" className="font-heading text-headline font-light">
            Gestión inmobiliaria y datos del mercado, en el mismo equipo
          </h2>
          <p className="mt-6 max-w-xl leading-relaxed text-[var(--ds-mute)]">
            Radar Inversión nace de la experiencia en gestión inmobiliaria y en el análisis de datos del mercado. Creemos
            que decidir una compra de inversión debería apoyarse en cifras verificables y no en la intuición.
          </p>
          <p className="mt-4 max-w-xl leading-relaxed text-[var(--ds-mute)]">
            Analizamos y orientamos: no tramitamos compraventas ni sustituimos a un asesor. Te damos los datos para
            priorizar mejor y hacer mejores preguntas.
          </p>
          <Button href="/sobre-nosotros" variant="secondary" className="mt-8">
            Conoce el proyecto
          </Button>
        </Reveal>
      </div>
    </SectionShell>
  );
}
