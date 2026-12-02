import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { SectionShell } from "@/components/ui/SectionShell";
import { ASSET_TYPES, VENDER_PROCESS_STEPS } from "@/content/vender";
import { HONORARIOS_FALLBACK, LEGAL, VALUATION_NOTICE } from "@/lib/legal-config";
import { Reveal } from "@/components/marketing/Reveal";
import { AssetPictogram } from "./AssetPictogram";
import { OwnerLeadForm } from "./OwnerLeadForm";

export function VenderHubHero({
  title,
  subtitle,
  barcelona,
}: {
  title: string;
  subtitle: string;
  barcelona?: boolean;
}) {
  return (
    <section className="ds ds-dark relative overflow-hidden border-b border-white/10">
      <div className="absolute inset-0">
        <ImageSlot id="skyline-tejados" ratio="21/9" priority overlay={55} className="h-full w-full object-cover" />
      </div>
      <div className="relative mx-auto flex max-w-[1180px] flex-col gap-6 px-5 py-24 sm:px-8 lg:py-32">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-lime-300/90">
          {barcelona ? "Barcelona y área metropolitana" : "Captación confidencial"}
        </p>
        <h1 className="max-w-3xl font-heading text-4xl font-light text-white md:text-5xl">{title}</h1>
        <p className="max-w-2xl text-lg text-white/75">{subtitle}</p>
        <p className="text-xs uppercase tracking-widest text-white/50">{VALUATION_NOTICE}</p>
        <div className="flex flex-wrap gap-3">
          <Button href="#formulario-propietario">Solicita una valoración orientativa</Button>
          <Button href="/inversores-patrimoniales" variant="secondary">
            Soy inversor patrimonial
          </Button>
        </div>
      </div>
    </section>
  );
}

export function VenderTypesGrid() {
  return (
    <SectionShell variant="light" labelledBy="tipos-activo">
      <h2 id="tipos-activo" className="font-heading text-title font-medium">
        Activos que encajamos con inversores
      </h2>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ASSET_TYPES.map((a) => (
          <Reveal key={a.id}>
            <Link
              href={`/vender/${a.slug}`}
              className="flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--ds-line)] transition hover:border-[var(--ds-fg)]"
            >
              <ImageSlot id={a.heroImageId} ratio="16/9" overlay={40} rounded={false} bordered />
              <div className="flex flex-1 flex-col p-5">
                <AssetPictogram id={a.id} className="text-[var(--ds-fg)]" />
                <h3 className="mt-4 font-heading text-lg">{a.h1.replace(/^Vende tu /, "")}</h3>
                <p className="mt-2 flex-1 text-sm text-[var(--ds-mute)]">{a.subtitle.slice(0, 120)}…</p>
                <span className="mt-4 text-sm font-medium underline underline-offset-4">Ver página</span>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </SectionShell>
  );
}

export function VenderProcessSection() {
  return (
    <SectionShell variant="dark" labelledBy="proceso-vender">
      <h2 id="proceso-vender" className="font-heading text-title font-medium text-white">
        Cómo funciona
      </h2>
      <ol className="mt-10 grid gap-6 md:grid-cols-2">
        {VENDER_PROCESS_STEPS.map((step, i) => (
          <li key={step} className="flex gap-4 text-white/80">
            <span className="tnum font-heading text-3xl font-light text-lime-300/80">0{i + 1}</span>
            <p className="pt-2">{step}</p>
          </li>
        ))}
      </ol>
    </SectionShell>
  );
}

export function VenderFormSection({ sourcePage }: { sourcePage: string }) {
  const honorarios = LEGAL.honorariosCopy ?? HONORARIOS_FALLBACK;
  return (
  <>
      <SectionShell variant="light" labelledBy="condiciones-hub">
        <h2 id="condiciones-hub" className="font-heading text-title font-medium">
          Condiciones
        </h2>
        <p className="mt-4 max-w-2xl text-[var(--ds-mute)]">{honorarios}</p>
      </SectionShell>
      <section id="formulario-propietario" aria-labelledby="formulario-hub" className="ds ds-light bg-lime-300 py-16 text-lime-ink md:py-24">
        <div className="mx-auto w-full max-w-[1180px] px-5 sm:px-8">
          <div className="mx-auto max-w-2xl">
            <h2 id="formulario-hub" className="font-heading text-title font-medium">
              Cuéntanos tu inmueble
            </h2>
            <p className="mt-2 text-sm opacity-80">{VALUATION_NOTICE}</p>
            <div className="mt-8">
              <OwnerLeadForm sourcePage={sourcePage} />
            </div>
            <p className="mt-6 text-center text-sm opacity-90">
              ¿Prefieres correo?{" "}
              <a
                href={`mailto:${LEGAL.email}?subject=${encodeURIComponent("Valoración orientativa — inmueble")}&body=${encodeURIComponent("Hola,\n\nMe gustaría información sobre vender mi inmueble.\n\n")}`}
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