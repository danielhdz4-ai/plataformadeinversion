import { Button } from "@/components/ui/Button";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { SectionShell } from "@/components/ui/SectionShell";
import { FinalCta } from "@/components/marketing/FinalCta";
import { PageHero } from "@/components/marketing/PageHero";
import { Prose } from "@/components/marketing/Prose";
import { RelatedLinks } from "@/components/marketing/RelatedLinks";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Sobre nosotros: el equipo de Radar Inversión",
  description:
    "Conoce al equipo detrás de Radar Inversión: gestión inmobiliaria y análisis de datos para invertir en vivienda en España.",
  path: "/sobre-nosotros",
});

export default function SobreNosotrosPage() {
  return (
    <>
      <PageHero
        eyebrow="Sobre nosotros"
        title="Sobre nosotros: gestión inmobiliaria y datos del mercado"
        intro="Radar Inversión existe para que decidir una compra de inversión se apoye en cifras verificables."
        crumbs={[{ name: "Sobre nosotros", path: "/sobre-nosotros" }]}
        updated="29 de noviembre de 2026"
      />
      <SectionShell variant="light" className="!pb-0">
        <ImageSlot id="skyline-tejados" ratio="21/9" bordered sizes="(min-width: 1280px) 1216px, 100vw" />
      </SectionShell>
      <Prose>
        <h2>Por qué existe Radar Inversión</h2>
        <p>
          Buscar pisos para invertir suele significar abrir decenas de pestañas, comparar precios a ojo y fiarse de la
          intuición. Radar Inversión reúne los anuncios, los contrasta con datos oficiales y los ordena con un score que
          se puede explicar.
        </p>
        <h2>Qué hacemos y qué no</h2>
        <p>
          Analizamos y orientamos. No tramitamos compraventas, no tasamos y no damos asesoramiento financiero. Nuestro
          trabajo es ahorrarte tiempo filtrando y darte los números para que hagas mejores preguntas.
        </p>
        <h2>Cómo trabajamos</h2>
        <ul>
          <li>Datos reales o nada: si una cifra no se puede respaldar, no se muestra.</li>
          <li>Metodología pública: puedes revisar cómo se calcula cada número.</li>
          <li>Sin promesas de rentabilidad: las estimaciones no garantizan resultados.</li>
        </ul>
      </Prose>
      <SectionShell variant="light" className="!pt-0">
        <div className="mx-auto grid max-w-3xl gap-6 sm:grid-cols-2">
          <ImageSlot id="reunion-1" ratio="4/5" bordered sizes="(min-width: 640px) 400px, 100vw" />
          <ImageSlot id="reunion-2" ratio="4/5" bordered sizes="(min-width: 640px) 400px, 100vw" />
        </div>
        <div className="mx-auto mt-10 max-w-3xl">
          <Button href="/contacto" variant="secondary">
            Escríbenos
          </Button>
        </div>
      </SectionShell>
      <RelatedLinks
        links={[
          { href: "/metodologia", title: "Metodología" },
          { href: "/fuentes-de-datos", title: "Fuentes de datos" },
          { href: "/contacto", title: "Contacto" },
        ]}
      />
      <FinalCta />
    </>
  );
}
