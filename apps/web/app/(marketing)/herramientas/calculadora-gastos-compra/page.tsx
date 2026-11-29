import { FinalCta } from "@/components/marketing/FinalCta";
import { JsonLd } from "@/components/marketing/JsonLd";
import { PageHero } from "@/components/marketing/PageHero";
import { Prose } from "@/components/marketing/Prose";
import { PurchaseCalculators } from "@/components/marketing/PurchaseCalculators";
import { RelatedLinks } from "@/components/marketing/RelatedLinks";
import { absoluteUrl, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Calculadora de gastos de compra de una vivienda",
  description:
    "Suma ITP, notaría, registro y gestoría para conocer el coste real de comprar un piso de segunda mano en tu comunidad autónoma.",
  path: "/herramientas/calculadora-gastos-compra",
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Calculadora de gastos de compra",
          applicationCategory: "FinanceApplication",
          operatingSystem: "Web",
          url: absoluteUrl("/herramientas/calculadora-gastos-compra"),
          offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
        }}
      />
      <PageHero
        eyebrow="Herramienta gratuita"
        title="Calculadora de gastos de compra de una vivienda"
        intro="El precio del anuncio no es lo que cuesta comprar. Calcula el coste total con impuestos y gastos."
        crumbs={[
          { name: "Herramientas", path: "/herramientas" },
          { name: "Gastos de compra", path: "/herramientas/calculadora-gastos-compra" },
        ]}
        updated="29 de noviembre de 2026"
      />
      <PurchaseCalculators mode="gastos" />
      <Prose>
        <h2>Qué gastos tiene comprar una vivienda</h2>
        <ul>
          <li>
            <strong>Impuesto:</strong> ITP en segunda mano; en obra nueva se aplican IVA y AJD.
          </li>
          <li>
            <strong>Notaría y registro:</strong> aranceles que dependen del precio y de las escrituras.
          </li>
          <li>
            <strong>Gestoría:</strong> tramitación de la inscripción y los impuestos.
          </li>
          <li>
            <strong>Tasación e hipoteca:</strong> si financias, añade tasación y posibles comisiones.
          </li>
        </ul>
        <p>
          La calculadora usa una estimación del 1 % del precio más 300 € para notaría, registro y gestoría. Pide
          presupuestos reales antes de firmar.
        </p>
      </Prose>
      <RelatedLinks
        links={[
          { href: "/herramientas/calculadora-itp", title: "Calculadora de ITP" },
          { href: "/guias/compra/checklist-antes-de-comprar", title: "Checklist antes de comprar" },
          { href: "/metodologia", title: "Metodología" },
        ]}
      />
      <FinalCta />
    </>
  );
}
