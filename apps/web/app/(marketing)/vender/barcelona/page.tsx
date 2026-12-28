import { Breadcrumbs } from "@/components/marketing/PageHero";
import { JsonLd } from "@/components/marketing/JsonLd";
import {
  VenderFormSection,
  VenderHubHero,
  VenderProcessSection,
  VenderTypesGrid,
} from "@/components/vender/VenderHubSections";
import { BARCELONA_CAPTURE_LANDINGS, barcelonaCapturePath } from "@/content/vender-barcelona-capture";
import { VENDER_BARCELONA } from "@/content/vender";
import Link from "next/link";
import { RelatedLinks } from "@/components/marketing/RelatedLinks";
import { captureLandingPath } from "@/lib/marketing/capture-landings";
import { LEGAL } from "@/lib/legal-config";
import { pageMetadata, serviceLd } from "@/lib/seo";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { SectionShell } from "@/components/ui/SectionShell";

export const metadata = pageMetadata({
  title: VENDER_BARCELONA.seoTitle,
  description: VENDER_BARCELONA.seoDescription,
  path: VENDER_BARCELONA.path,
  absoluteTitle: true,
  ogImageId: "skyline-tejados",
});

export default function VenderBarcelonaPage() {
  const crumbs = [
    { name: "Vender a inversores", path: "/vender" },
    { name: "Barcelona", path: VENDER_BARCELONA.path },
  ];
  return (
    <>
      <JsonLd
        data={[
          serviceLd({
            name: VENDER_BARCELONA.h1,
            description: VENDER_BARCELONA.seoDescription,
            path: VENDER_BARCELONA.path,
            areaServed: "Barcelona y área metropolitana",
            useRealEstateAgent: Boolean(LEGAL.registry),
          }),
        ]}
      />
      <Usage crumbs={crumbs} />
      <VenderHubHero title={VENDER_BARCELONA.h1} subtitle={VENDER_BARCELONA.subtitle} barcelona />
      <SectionShell variant="light" labelledBy="zonas">
        <h2 id="zonas" className="font-heading text-title font-medium">
          Municipios donde empezamos
        </h2>
        <p className="mt-4 max-w-2xl text-[var(--ds-mute)]">
          Trabajamos por zonas, no publicamos listados por municipio. Si tu activo está en el área metropolitana,
          indícalo en el formulario.
        </p>
        <div className="mt-10">
          <ImageSlot id="suelo-vista-aerea-viviendas" ratio="16/9" overlay={45} />
        </div>
        <ul className="mt-8 flex flex-wrap gap-2">
          {VENDER_BARCELONA.municipios.map((m) => (
            <li
              key={m}
              className="rounded-full border border-[var(--ds-line)] px-3 py-1 text-sm text-[var(--ds-mute)]"
            >
              {m}
            </li>
          ))}
        </ul>
      </SectionShell>
      <SectionShell variant="dark" labelledBy="captacion-barcelona">
        <h2 id="captacion-barcelona" className="font-heading text-title font-medium text-white">
          Captación por tipo de activo en Barcelona
        </h2>
        <p className="mt-4 max-w-2xl text-white/75">
          Landings específicas para propietarios que necesitan vender: inversores de Radar Inversión en el área de
          Barcelona, gestor dedicado y visita al inmueble.
        </p>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2">
          {BARCELONA_CAPTURE_LANDINGS.map((l) => (
            <li key={l.slug}>
              <Link
                href={barcelonaCapturePath(l.slug)}
                className="block rounded-xl border border-white/15 px-4 py-3 text-sm text-white/90 transition hover:border-lime-300/50 hover:text-white"
              >
                {l.h1}
              </Link>
            </li>
          ))}
        </ul>
      </SectionShell>
      <VenderTypesGrid />
      <VenderProcessSection />
      <RelatedLinks
        variant="light"
        title="¿Buscas invertir, no vender?"
        links={[
          {
            href: captureLandingPath("que-es-radar-inversion"),
            title: "Qué es Radar Inversión",
            text: "Entra en la plataforma, regístrate gratis y elige Starter o Plus.",
          },
          {
            href: captureLandingPath("mejores-inmuebles-para-invertir-espana"),
            title: "Mejores inmuebles para invertir",
            text: "Oportunidades en España ordenadas por score y precio relativo.",
          },
          {
            href: "/oportunidades",
            title: "Escaparate de oportunidades",
            text: "Inventario vivo con descuento verificado y ROI.",
          },
        ]}
      />
      <VenderFormSection sourcePage={VENDER_BARCELONA.path} />
    </>
  );
}

function Usage({ crumbs }: { crumbs: { name: string; path: string }[] }) {
  return (
    <p className="ds ds-dark px-5 pt-28 sm:px-8">
      <span className="mx-auto block max-w-[1180px]">
        <Breadcrumbs items={crumbs} />
      </span>
    </p>
  );
}