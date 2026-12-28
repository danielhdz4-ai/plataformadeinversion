import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { SectionShell } from "@/components/ui/SectionShell";
import type { BarcelonaCaptureLanding as Landing } from "@/content/vender-barcelona-capture";
import {
  BARCELONA_CAPTURE_HONORARIOS,
  BARCELONA_CAPTURE_LANDINGS,
  BARCELONA_CAPTURE_PROCESS,
  barcelonaCapturePath,
} from "@/content/vender-barcelona-capture";
import { VENDER_BARCELONA } from "@/content/vender";
import { LEGAL, VALUATION_NOTICE } from "@/lib/legal-config";
import { faqPageLd, serviceLd } from "@/lib/seo";
import { JsonLd } from "@/components/marketing/JsonLd";
import { RelatedLinks } from "@/components/marketing/RelatedLinks";
import { Reveal } from "@/components/marketing/Reveal";
import { captureLandingPath } from "@/lib/marketing/capture-landings";
import { OwnerLeadForm } from "./OwnerLeadForm";

export function BarcelonaCaptureLanding({ content }: { content: Landing }) {
  const path = barcelonaCapturePath(content.slug);
  const h = content.headings;
  const others = BARCELONA_CAPTURE_LANDINGS.filter((l) => l.slug !== content.slug).slice(0, 4);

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
          faqPageLd(content.faqs),
        ]}
      />
      <section className="ds ds-dark relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0">
          <ImageSlot
            id={content.heroImageId}
            ratio="21/9"
            priority
            overlay={58}
            className="h-full w-full object-cover"
          />
        </div>
        <div className="relative mx-auto flex max-w-[1180px] flex-col gap-6 px-5 py-24 sm:px-8 lg:py-32">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-lime-300/90">{content.heroEyebrow}</p>
          <h1 className="max-w-3xl font-heading text-4xl font-light text-white md:text-5xl">{content.h1}</h1>
          <p className="max-w-2xl text-lg text-white/75">{content.subtitle}</p>
          <p className="text-xs uppercase tracking-widest text-white/50">{VALUATION_NOTICE}</p>
          <div className="flex flex-wrap gap-3">
            <Button href="#formulario-propietario">Contactar con Radar Inversión</Button>
            <Button href="#que-es-radar" variant="secondary">
              Qué es Radar Inversión
            </Button>
          </div>
        </div>
      </section>

      <SectionShell variant="light" labelledBy="que-es-radar" id="que-es-radar">
        <Reveal>
          <h2 id="que-es-radar" className="font-heading text-title font-medium">
            {h.radar}
          </h2>
          <p className="mt-6 max-w-3xl text-lg text-[var(--ds-mute)]">{content.radarPitch}</p>
          <p className="mt-4 max-w-3xl text-[var(--ds-mute)]">{content.serviceContext}</p>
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
        <Reveal>
          <h2 id="precio-m2" className="font-heading text-title font-medium">
            {h.priceM2}
          </h2>
          <p className="mt-4 max-w-3xl text-[var(--ds-mute)]">{content.priceM2Context}</p>
        </Reveal>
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
            <p className="mt-4 text-white/70">{content.visitPitch}</p>
            <p className="mt-6 text-sm text-lime-300/90">
              Tras tu mensaje, un{" "}
              <strong className="font-medium text-lime-200">gestor especializado de Radar Inversión</strong> se pondrá
              en contacto contigo para preparar la visita y, con tu autorización, buscar comprador.
            </p>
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

      <RelatedLinks
        variant="light"
        title="Inversores en Barcelona"
        links={[
          {
            href: captureLandingPath("que-es-radar-inversion"),
            title: "Qué es Radar Inversión",
            text: "La red de inversores que presenta tu inmueble usa esta plataforma. Conócela y regístrate.",
          },
          {
            href: "/oportunidades",
            title: "Oportunidades en España",
            text: "Mismo radar: mejores fichas por score en el escaparate nacional.",
          },
          {
            href: VENDER_BARCELONA.path,
            title: "Hub vender en Barcelona",
            text: "Volver al índice de captación para propietarios.",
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
              <Link href={barcelonaCapturePath(l.slug)} className="text-sm underline underline-offset-4 text-[var(--ds-mute)] hover:text-[var(--ds-fg)]">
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

      <SectionShell variant="dark" labelledBy="faq-captacion">
        <h2 id="faq-captacion" className="font-heading text-title font-medium text-white">
          {h.faq}
        </h2>
        <dl className="mt-8 space-y-6">
          {content.faqs.map((f) => (
            <div key={f.q}>
              <dt className="font-medium text-white">{f.q}</dt>
              <dd className="mt-2 text-sm text-white/75">
                {f.a}
                {f.legalDraft ? (
                  <span className="mt-2 block text-[11px] uppercase tracking-widest text-lime-300/80">
                    Borrador — revisión legal pendiente
                  </span>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>
      </SectionShell>

      <section
        id="formulario-propietario"
        aria-labelledby="formulario-captacion"
        className="ds ds-light bg-lime-300 py-16 text-lime-ink md:py-24"
      >
        <div className="mx-auto w-full max-w-[1180px] px-5 sm:px-8">
          <div className="mx-auto max-w-2xl">
            <h2 id="formulario-captacion" className="font-heading text-title font-medium">
              {h.contact}
            </h2>
            <p className="mt-2 text-sm opacity-90">
              Déjanos tus datos. Un gestor especializado de Radar Inversión te contactará para coordinar la visita y
              valorar cómo presentar tu inmueble a inversores.
            </p>
            <p className="mt-2 text-xs opacity-80">{VALUATION_NOTICE}</p>
            <div className="mt-8">
              <OwnerLeadForm
                sourcePage={path}
                defaultAsset={content.defaultAsset}
                defaultMunicipality="Barcelona"
              />
            </div>
            <p className="mt-6 text-center text-sm opacity-90">
              ¿Prefieres correo?{" "}
              <a
                href={`mailto:${LEGAL.email}?subject=${encodeURIComponent(content.h1)}&body=${encodeURIComponent("Hola,\n\nMe gustaría información sobre vender mi inmueble en Barcelona.\n\n")}`}
                className="font-medium underline underline-offset-4"
              >
                Escríbenos a {LEGAL.email}
              </a>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}