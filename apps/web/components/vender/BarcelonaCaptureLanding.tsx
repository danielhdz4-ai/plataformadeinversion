import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { SectionShell } from "@/components/ui/SectionShell";
import { FaqSection } from "@/components/marketing/FaqSection";
import { Testimonials, type Testimonial } from "@/components/marketing/Testimonials";
import type { BarcelonaCaptureLanding as Landing } from "@/content/vender-barcelona-capture";
import {
  BARCELONA_CAPTURE_HONORARIOS,
  BARCELONA_CAPTURE_LANDINGS,
  BARCELONA_CAPTURE_PROCESS,
  BARCELONA_EXTRA_FAQS,
  BARCELONA_SERVICE_BULLETS,
  BARCELONA_SERVICE_DEEP,
  barcelonaCapturePath,
} from "@/content/vender-barcelona-capture";
import sellerTestimonials from "@/content/vender-barcelona-testimonials.json";
import { VENDER_BARCELONA } from "@/content/vender";
import { BARCELONA_CAPTURE_MEDIA } from "@/lib/vender/barcelona-capture-media";
import { LEGAL, VALUATION_NOTICE } from "@/lib/legal-config";
import { serviceLd } from "@/lib/seo";
import { JsonLd } from "@/components/marketing/JsonLd";
import { RelatedLinks } from "@/components/marketing/RelatedLinks";
import { Reveal } from "@/components/marketing/Reveal";
import { captureLandingPath } from "@/lib/marketing/capture-landings";
import { OwnerLeadForm } from "./OwnerLeadForm";

function CapturePhoto({
  src,
  alt,
  ratio = "16/9",
  priority = false,
}: {
  src: string;
  alt: string;
  ratio?: string;
  priority?: boolean;
}) {
  const aspect = ratio.replace("/", " / ");
  return (
    <div className="relative w-full overflow-hidden rounded-tile" style={{ aspectRatio: aspect }}>
      <Image src={src} alt={alt} fill className="object-cover" sizes="(min-width: 1024px) 50vw, 100vw" priority={priority} />
    </div>
  );
}

const DEFAULT_HEADINGS = {
  gallery: "Barcelona y área metropolitana",
  gestorTeam: "Contacta con nuestro gestor y el equipo de inversión",
  testimonials: "Propietarios que vendieron con método",
  serviceDeep: "Así trabajamos contigo, paso a paso",
};

export function BarcelonaCaptureLanding({ content }: { content: Landing }) {
  const path = barcelonaCapturePath(content.slug);
  const h = { ...DEFAULT_HEADINGS, ...content.headings };
  const others = BARCELONA_CAPTURE_LANDINGS.filter((l) => l.slug !== content.slug).slice(0, 4);
  const allFaqs = [...content.faqs, ...BARCELONA_EXTRA_FAQS];
  const heroBarcelona = BARCELONA_CAPTURE_MEDIA.skyline[0];

  return (
    <>
      <JsonLd
        data={[
          serviceLd({
            name: content.h1,
            description: content.seoDescription,
            path,
            areaServed: "Barcelona y área metropolitana",
            useRealEstateAgent: Boolean(LEGAL.registry),
          }),
        ]}
      />

      <section className="ds ds-dark border-b border-lime-300/20 bg-gradient-to-r from-lime-400/15 to-transparent">
        <div className="mx-auto flex max-w-[1180px] flex-col items-start justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center sm:px-8">
          <p className="max-w-2xl text-sm text-white/90">
            <strong className="font-medium text-lime-200">Contacta con nuestro gestor en Barcelona.</strong> Te
            llamamos, valoramos tu inmueble con el equipo de inversión y preparamos la visita — sin compromiso.
          </p>
          <Button href="#formulario-propietario" size="md">
            Hablar con el gestor
          </Button>
        </div>
      </section>

      <section className="ds ds-dark relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0">
          <Image
            src={heroBarcelona.src}
            alt={heroBarcelona.alt}
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-black/58" aria-hidden />
        </div>
        <div className="relative mx-auto flex max-w-[1180px] flex-col gap-6 px-5 py-24 sm:px-8 lg:py-32">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-lime-300/90">{content.heroEyebrow}</p>
          <h1 className="max-w-3xl font-heading text-4xl font-light text-white md:text-5xl">{content.h1}</h1>
          <p className="max-w-2xl text-lg text-white/75">{content.subtitle}</p>
          <p className="text-xs uppercase tracking-widest text-white/50">{VALUATION_NOTICE}</p>
          <div className="flex flex-wrap gap-3">
            <Button href="#formulario-propietario">Contactar con gestor y equipo</Button>
            <Button href="#equipo-gestor" variant="secondary">
              Conocer al equipo
            </Button>
          </div>
        </div>
      </section>

      <SectionShell variant="light" labelledBy="galeria-barcelona">
        <h2 id="galeria-barcelona" className="font-heading text-title font-medium">
          {h.gallery}
        </h2>
        <p className="mt-3 max-w-2xl text-[var(--ds-mute)]">
          Trabajamos en Barcelona ciudad y en el área metropolitana: cada barrio tiene un mercado distinto y nuestro
          gestor lo tiene en cuenta en la valoración.
        </p>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {BARCELONA_CAPTURE_MEDIA.skyline.map((img) => (
            <CapturePhoto key={img.src} src={img.src} alt={img.alt} ratio="4/3" />
          ))}
        </div>
      </SectionShell>

      <SectionShell variant="dark" labelledBy="equipo-gestor" id="equipo-gestor">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <h2 id="equipo-gestor" className="font-heading text-title font-medium text-white">
              {h.gestorTeam}
            </h2>
            <p className="mt-4 text-white/85">
              Al contactar, hablas con un <strong className="text-lime-200">gestor especializado</strong> de Radar
              Inversión: conoce Barcelona, agenda la visita a tu vivienda o local y recoge la información que el{" "}
              <strong className="text-lime-200">equipo de inversión</strong> necesita para el primer análisis
              (metros, estado, €/m², expectativa de precio).
            </p>
            <p className="mt-4 text-white/75">{content.visitPitch}</p>
            <ul className="mt-6 space-y-2 text-sm text-white/70">
              {BARCELONA_SERVICE_BULLETS.map((b) => (
                <li key={b} className="flex gap-2">
                  <span className="text-lime-300" aria-hidden>
                    ·
                  </span>
                  {b}
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <Button href="#formulario-propietario">Solicitar valoración orientativa</Button>
            </div>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <CapturePhoto src={BARCELONA_CAPTURE_MEDIA.gestor.src} alt={BARCELONA_CAPTURE_MEDIA.gestor.alt} ratio="4/3" />
            <CapturePhoto src={BARCELONA_CAPTURE_MEDIA.equipo.src} alt={BARCELONA_CAPTURE_MEDIA.equipo.alt} ratio="4/3" />
          </div>
        </div>
      </SectionShell>

      <SectionShell variant="light" labelledBy="servicio-profundidad">
        <Reveal>
          <h2 id="servicio-profundidad" className="font-heading text-title font-medium">
            {h.serviceDeep}
          </h2>
          <p className="mt-6 max-w-3xl text-lg text-[var(--ds-mute)]">{BARCELONA_SERVICE_DEEP}</p>
          <div className="mt-10 grid gap-8 lg:grid-cols-2">
            <CapturePhoto
              src={BARCELONA_CAPTURE_MEDIA.visita.src}
              alt={BARCELONA_CAPTURE_MEDIA.visita.alt}
              ratio="16/10"
            />
            <div>
              <h3 className="font-heading text-lg font-medium">Qué es Radar Inversión para ti como propietario</h3>
              <p className="mt-3 text-[var(--ds-mute)]">{content.radarPitch}</p>
              <p className="mt-3 text-[var(--ds-mute)]">{content.serviceContext}</p>
            </div>
          </div>
        </Reveal>
      </SectionShell>

      <SectionShell variant="light" labelledBy="que-es-radar" id="que-es-radar">
        <Reveal>
          <h2 id="que-es-radar" className="font-heading text-title font-medium">
            {h.radar}
          </h2>
          <p className="mt-6 max-w-3xl text-lg text-[var(--ds-mute)]">{content.investorFocus}</p>
        </Reveal>
      </SectionShell>

      <SectionShell variant="dark" labelledBy="zona-barcelona">
        <Reveal>
          <h2 id="zona-barcelona" className="font-heading text-title font-medium text-white">
            {h.zone}
          </h2>
          <p className="mt-4 max-w-3xl text-white/80">{content.zoneBarrios}</p>
        </Reveal>
      </SectionShell>

      <SectionShell variant="light" labelledBy="precio-m2">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <h2 id="precio-m2" className="font-heading text-title font-medium">
              {h.priceM2}
            </h2>
            <p className="mt-4 max-w-3xl text-[var(--ds-mute)]">{content.priceM2Context}</p>
          </div>
          <CapturePhoto
            src={BARCELONA_CAPTURE_MEDIA.interiorPiso.src}
            alt={BARCELONA_CAPTURE_MEDIA.interiorPiso.alt}
            ratio="4/3"
          />
        </div>
      </SectionShell>

      <SectionShell variant="dark" labelledBy="venta-facil">
        <Reveal>
          <h2 id="venta-facil" className="font-heading text-title font-medium text-white">
            {h.easySell}
          </h2>
          <p className="mt-4 max-w-3xl text-white/85">{content.easySell}</p>
        </Reveal>
      </SectionShell>

      <SectionShell variant="dark" labelledBy="inversores-barcelona">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <h2 id="inversores-barcelona" className="font-heading text-title font-medium text-white">
              {h.investors}
            </h2>
            <p className="mt-4 text-white/80">{content.investorFocus}</p>
          </Reveal>
          {content.sectionImageId ? (
            <Reveal delay={0.05}>
              <ImageSlot id={content.sectionImageId} ratio="4/3" overlay={48} />
            </Reveal>
          ) : null}
        </div>
      </SectionShell>

      <SectionShell variant="light" labelledBy="problemas-captacion">
        <h2 id="problemas-captacion" className="font-heading text-title font-medium">
          {h.problems}
        </h2>
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          {content.problems.map((p) => (
            <li key={p} className="flex gap-3 text-[var(--ds-mute)]">
              <span className="mt-2 h-px w-4 shrink-0 bg-[var(--ds-accent-line)]" aria-hidden />
              {p}
            </li>
          ))}
        </ul>
      </SectionShell>

      <SectionShell variant="dark" labelledBy="proceso-captacion" id="proceso">
        <h2 id="proceso-captacion" className="font-heading text-title font-medium text-white">
          {h.process}
        </h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-2">
          {BARCELONA_CAPTURE_PROCESS.map((step, i) => (
            <li key={step} className="flex gap-4 text-white/85">
              <span className="tnum font-heading text-3xl font-light text-lime-300/80">0{i + 1}</span>
              <p className="pt-2">{step}</p>
            </li>
          ))}
        </ol>
      </SectionShell>

      <SectionShell variant="light" labelledBy="requisitos-captacion">
        <h2 id="requisitos-captacion" className="font-heading text-title font-medium">
          {h.requirements}
        </h2>
        <ul className="mt-8 space-y-3 text-[var(--ds-mute)]">
          {content.requirements.map((r) => (
            <li key={r} className="flex gap-3">
              <span className="text-[var(--ds-fg)]" aria-hidden>
                ·
              </span>
              {r}
            </li>
          ))}
        </ul>
      </SectionShell>

      <Testimonials
        items={sellerTestimonials as Testimonial[]}
        variant="light"
        title={h.testimonials ?? DEFAULT_HEADINGS.testimonials}
      />

      <RelatedLinks
        variant="light"
        title="Inversores en Barcelona"
        links={[
          {
            href: captureLandingPath("que-es-radar-inversion"),
            title: "Qué es Radar Inversión",
            text: "La red de inversores que presenta tu inmueble usa esta plataforma.",
          },
          {
            href: "/oportunidades",
            title: "Oportunidades en España",
            text: "Escaparate nacional con score y descuento verificado.",
          },
          {
            href: VENDER_BARCELONA.path,
            title: "Hub vender en Barcelona",
            text: "Índice de captación para propietarios.",
          },
        ]}
      />

      <SectionShell variant="light" labelledBy="otras-landings-barcelona">
        <h2 id="otras-landings-barcelona" className="font-heading text-title font-medium">
          Otras captaciones en Barcelona
        </h2>
        <ul className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <li>
            <Link href={VENDER_BARCELONA.path} className="text-sm font-medium underline underline-offset-4">
              Hub Barcelona
            </Link>
          </li>
          {others.map((l) => (
            <li key={l.slug}>
              <Link
                href={barcelonaCapturePath(l.slug)}
                className="text-sm underline underline-offset-4 text-[var(--ds-mute)] hover:text-[var(--ds-fg)]"
              >
                {l.h1}
              </Link>
            </li>
          ))}
        </ul>
      </SectionShell>

      <SectionShell variant="light" labelledBy="honorarios-captacion" id="honorarios">
        <h2 id="honorarios-captacion" className="font-heading text-title font-medium">
          {h.fees}
        </h2>
        <p className="mt-4 max-w-3xl text-lg text-[var(--ds-mute)]">{BARCELONA_CAPTURE_HONORARIOS}</p>
        <p className="mt-3 max-w-3xl text-sm text-[var(--ds-mute)]">{VALUATION_NOTICE}</p>
      </SectionShell>

      <FaqSection items={allFaqs} variant="dark" />

      <section
        id="formulario-propietario"
        aria-labelledby="formulario-captacion"
        className="ds ds-light bg-lime-300 py-16 text-lime-ink md:py-24"
      >
        <div className="mx-auto w-full max-w-[1180px] px-5 sm:px-8">
          <div className="mx-auto grid max-w-5xl gap-12 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <h2 id="formulario-captacion" className="font-heading text-title font-medium">
                {h.contact}
              </h2>
              <p className="mt-3 text-sm opacity-95">
                Cuéntanos tu inmueble en Barcelona. <strong>Un gestor especializado</strong> te contactará y, junto al{" "}
                <strong>equipo de inversión</strong>, hará un primer análisis y preparará la visita si procede.
              </p>
              <div className="mt-6 overflow-hidden rounded-tile">
                <CapturePhoto
                  src={BARCELONA_CAPTURE_MEDIA.gestor.src}
                  alt={BARCELONA_CAPTURE_MEDIA.gestor.alt}
                  ratio="4/3"
                />
              </div>
              <p className="mt-4 text-xs opacity-80">{VALUATION_NOTICE}</p>
              <p className="mt-4 text-sm opacity-90">
                ¿Prefieres correo?{" "}
                <a
                  href={`mailto:${LEGAL.email}?subject=${encodeURIComponent(content.h1)}&body=${encodeURIComponent("Hola,\n\nMe gustaría que un gestor me contacte para valorar mi inmueble en Barcelona.\n\n")}`}
                  className="font-medium underline underline-offset-4"
                >
                  {LEGAL.email}
                </a>
              </p>
            </div>
            <div className="rounded-tile bg-white/40 p-6 shadow-sm backdrop-blur-sm md:p-8">
              <OwnerLeadForm
                sourcePage={path}
                defaultAsset={content.defaultAsset}
                defaultMunicipality="Barcelona"
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}