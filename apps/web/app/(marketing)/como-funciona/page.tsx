import { FinalCta } from "@/components/marketing/FinalCta";
import { HowItWorks } from "@/components/marketing/HowItWorks";
import { PageHero } from "@/components/marketing/PageHero";
import { Prose } from "@/components/marketing/Prose";
import { RelatedLinks } from "@/components/marketing/RelatedLinks";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Cómo funciona Radar Inversión en 3 pasos",
  description:
    "Elige zona, revisa el score explicado y calcula tu rentabilidad. Así encuentras pisos para invertir con datos en Radar Inversión.",
  path: "/como-funciona",
});

export default function ComoFuncionaPage() {
  return (
    <>
      <PageHero
        eyebrow="Cómo funciona"
        title="Cómo funciona Radar Inversión: de la búsqueda a la decisión"
        intro="Un proceso en tres pasos para pasar de miles de anuncios a las pocas oportunidades que merecen una visita."
        crumbs={[{ name: "Cómo funciona", path: "/como-funciona" }]}
        updated="29 de noviembre de 2026"
      />
      <HowItWorks />
      <Prose>
        <h2>Qué hay detrás del radar</h2>
        <p>
          Cada día recopilamos anuncios activos de venta y de alquiler de portales públicos. Por cada anuncio
          calculamos una valoración de referencia con precios notariales y datos del entorno, estimamos la renta con
          comparables cercanos y obtenemos un score de 0 a 100. Solo los anuncios con descuento y rentabilidad razonables
          llegan al escaparate.
        </p>
        <h2>Qué verás en cada oportunidad</h2>
        <ul>
          <li>Precio, valoración de referencia y porcentaje de descuento.</li>
          <li>ROI neto estimado sobre el coste total de compra.</li>
          <li>Score con el desglose punto a punto y la confianza de la renta estimada.</li>
          <li>Enlace al anuncio original para contactar con el vendedor.</li>
        </ul>
        <h2>Qué no hacemos</h2>
        <p>
          Radar Inversión analiza y orienta. No tramitamos compraventas, no tasamos inmuebles ni damos asesoramiento
          financiero. Las cifras son estimaciones basadas en datos públicos; comprueba siempre la información con el
          vendedor y con un profesional antes de decidir.
        </p>
      </Prose>
      <RelatedLinks
        links={[
          { href: "/metodologia", title: "Metodología del score", text: "Qué suma y qué resta cada factor." },
          { href: "/fuentes-de-datos", title: "Fuentes de datos", text: "Catastro, Notariado e INE." },
          { href: "/herramientas", title: "Herramientas gratis", text: "Calculadoras de rentabilidad e ITP." },
        ]}
      />
      <FinalCta />
    </>
  );
}
