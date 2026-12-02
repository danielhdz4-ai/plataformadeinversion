import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { SectionShell } from "@/components/ui/SectionShell";
import type { AssetLandingContent } from "@/content/vender";
import { ASSET_TYPES, VENDER_PROCESS_STEPS } from "@/content/vender";
import { HONORARIOS_FALLBACK, LEGAL, VALUATION_NOTICE } from "@/lib/legal-config";
import { faqPageLd, serviceLd } from "@/lib/seo";
import { JsonLd } from "@/components/marketing/JsonLd";
import { Reveal } from "@/components/marketing/Reveal";
import { AssetPictogram } from "./AssetPictogram";
import { OwnerLeadForm } from "./OwnerLeadForm";

export function AssetLandingTemplate({ content }: { content: AssetLandingContent }) {
  const others = ASSET_TYPES.filter((a) => a.id !== content.id);
  const honorarios = LEGAL.honorariosCopy ?? HONORARIOS_FALLBACK;
  const service = serviceLd({
    name: content.h1,
    description: content.seoDescription,
    path: `/vender/${content.slug}`,
    useRealEstateAgent: Boolean(LEGAL.registry),
  });

  return (
    <>
      <JsonLd data={[service, faqPageLd(content.faqs)]} />
      <section className="ds ds-dark relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0">
          <ImageSlot
            id={content.heroImageId}
            ratio="21/9"
            priority
            overlay={content.heroOverlay ?? 58}
            className="h-full w-full object-cover"
          />
        </div>
        <div className="relative mx-auto flex max-w-[1180px] flex-col gap-6 px-5 py-24 sm:px-8 lg:py-32">
          <AssetPictogram id={content.pictogram} size={56} className="text-lime-300" />
          <h1 className="max-w-2xl font-heading text-4xl font-light text-white md:text-5xl">{content.h1}</h1>
          <p className="max-w-xl text-lg text-white/75">{content.subtitle}</p>
          <p className="text-xs uppercase tracking-widest text-lime-300/90">{VALUATION_NOTICE}</p>
          <div className="flex flex-wrap gap-3">
            <Button href="#formulario-propietario">Solicita una valoración orientativa</Button>
            <Button href="#como-funciona" variant="secondary">
              Cómo funciona
            </Button>
          </div>
        </div>
      </section>

      <SectionShell variant="light" labelledBy="problemas">
        <Reveal>
          <h2 id="problemas" className="font-heading text-title font-medium">
            Por qué cuesta vender este activo
          </h2>
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {content.problems.map((p) => (
              <li key={p} className="flex gap-3 text-[var(--ds-mute)]">
                <span className="mt-2 h-px w-4 shrink-0 bg-[var(--ds-accent-line)]" aria-hidden />
                {p}
              </li>
            ))}
          </ul>
        </Reveal>
      </SectionShell>

      <SectionShell variant="dark" labelledBy="solucion">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <h2 id="solucion" className="font-heading text-title font-medium text-white">
              Cómo te ayudamos
            </h2>
            <p className="mt-4 text-white/75">{content.solution}</p>
          </Reveal>
          {content.sectionImageId ? (
            <Reveal delay={0.05}>
              <ImageSlot
                id={content.sectionImageId}
                ratio="4/3"
                overlay={content.sectionImageOverlay ?? 50}
                position={content.sectionImagePosition}
              />
            </Reveal>
          ) : null}
        </div>
      </SectionShell>

      {content.sectionImageId2 ? (
        <SectionShell variant="light" labelledBy="contexto-activo">
          <div className="mx-auto max-w-4xl">
            <h2 id="contexto-activo" className="sr-only">
              Contexto del activo
            </h2>
            <ImageSlot id={content.sectionImageId2} ratio="16/9" overlay={content.sectionImageOverlay ?? 40} />
          </div>
        </SectionShell>
      ) : null}

      <SectionShell variant="light" labelledBy="como-funciona" id="como-funciona">
        <h2 id="como-funciona" className="font-heading text-title font-medium">
          Cómo funciona
        </h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-2">
          {VENDER_PROCESS_STEPS.map((step, i) => (
            <li key={step} className="flex gap-4">
              <span className="tnum font-heading text-3xl font-light text-[var(--ds-mute)]">0{i + 1}</span>
              <p className="pt-2 text-[var(--ds-mute)]">{step}</p>
            </li>
          ))}
        </ol>
        {content.id === "edificios" || content.id === "pisos-a-reformar" ? (
          <div className="mt-12 max-w-xl">
            <ImageSlot id="reunion-1" ratio="4/3" overlay={35} />
            <p className="mt-3 text-xs text-[var(--ds-mute)]">Cierre acompañado hasta notaría cuando las partes lo desean.</p>
          </div>
        ) : null}
      </SectionShell>

      <SectionShell variant="dark" labelledBy="requisitos">
        <h2 id="requisitos" className="font-heading text-title font-medium text-white">
          Qué información necesitamos
        </h2>
        <ul className="mt-8 space-y-3 text-white/80">
          {content.requirements.map((r) => (
            <li key={r} className="flex gap-3">
              <span className="text-lime-300" aria-hidden>
                ·
              </span>
              {r}
            </li>
          ))}
        </ul>
      </SectionShell>

      <SectionShell variant="light" labelledBy="confidencialidad">
        <h2 id="confidencialidad" className="font-heading text-title font-medium">
          Confidencialidad
        </h2>
        <p className="mt-4 max-w-2xl text-[var(--ds-mute)]">
          No publicamos tu inmueble ni revelamos dirección exacta sin tu permiso. Los inversores reciben solo una ficha
          ciega anonimizada. Tratamos los datos conforme al RGPD y nuestra{" "}
          <Link href="/legal/privacidad" className="underline">
            política de privacidad
          </Link>
          .
        </p>
      </SectionShell>

      <SectionShell variant="dark" labelledBy="condiciones">
        <h2 id="condiciones" className="font-heading text-title font-medium text-white">
          Condiciones
        </h2>
        <p className="mt-4 max-w-2xl text-white/75">{honorarios}</p>
      </SectionShell>

      <SectionShell variant="light" labelledBy="otros-activos">
        <h2 id="otros-activos" className="font-heading text-title font-medium">
          Otros activos que podemos presentar
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {others.map((a) => (
            <Link
              key={a.id}
              href={`/vender/${a.slug}`}
              className="flex items-center gap-4 rounded-2xl border border-[var(--ds-line)] p-4 transition hover:border-[var(--ds-fg)]"
            >
              <AssetPictogram id={a.id} className="text-[var(--ds-fg)]" />
              <span className="text-sm font-medium">{a.h1.replace(/^Vende tu /, "")}</span>
            </Link>
          ))}
        </div>
      </SectionShell>

      <SectionShell variant="dark" labelledBy="faq-vender">
        <h2 id="faq-vender" className="font-heading text-title font-medium text-white">
          Preguntas frecuentes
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

      <section id="formulario-propietario" aria-labelledby="formulario-propietario" className="ds ds-light bg-lime-300 py-16 text-lime-ink md:py-24">
        <div className="mx-auto w-full max-w-[1180px] px-5 sm:px-8">
          <div className="mx-auto max-w-2xl">
            <h2 id="formulario-propietario" className="font-heading text-title font-medium">
              Solicita una valoración orientativa
            </h2>
            <p className="mt-2 text-sm opacity-80">{VALUATION_NOTICE}</p>
            <div className="mt-8">
              <OwnerLeadForm sourcePage={`/vender/${content.slug}`} defaultAsset={content.id} />
            </div>
            <p className="mt-6 text-center text-sm opacity-90">
              ¿Prefieres correo?{" "}
              <a
                href={`mailto:${LEGAL.email}?subject=${encodeURIComponent(`Valoración orientativa — ${content.h1}`)}&body=${encodeURIComponent("Hola,\n\nMe gustaría información sobre vender mi inmueble.\n\n")}`}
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