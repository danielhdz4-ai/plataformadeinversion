import { FinalCta } from "@/components/marketing/FinalCta";
import { JsonLd } from "@/components/marketing/JsonLd";
import { LiveCalculator } from "@/components/marketing/LiveCalculator";
import { PageHero } from "@/components/marketing/PageHero";
import { Prose } from "@/components/marketing/Prose";
import { RelatedLinks } from "@/components/marketing/RelatedLinks";
import { absoluteUrl, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Calculadora de rentabilidad de alquiler (con hipoteca)",
  description:
    "Calcula la rentabilidad neta de un piso para alquilar con y sin hipoteca: ITP, gastos de cierre, cuota y cash flow anual. Gratis.",
  path: "/herramientas/calculadora-rentabilidad-alquiler",
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Calculadora de rentabilidad de alquiler",
          applicationCategory: "FinanceApplication",
          operatingSystem: "Web",
          url: absoluteUrl("/herramientas/calculadora-rentabilidad-alquiler"),
          offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
        }}
      />
      <PageHero
        eyebrow="Herramienta gratuita"
        title="Calculadora de rentabilidad de alquiler"
        intro="Introduce precio, renta e hipoteca y compara tu ROI sobre capital con y sin apalancamiento."
        crumbs={[
          { name: "Herramientas", path: "/herramientas" },
          { name: "Rentabilidad de alquiler", path: "/herramientas/calculadora-rentabilidad-alquiler" },
        ]}
        updated="29 de noviembre de 2026"
      />
      <LiveCalculator heading={false} />
      <Prose>
        <h2>Cómo interpretar el resultado</h2>
        <p>
          El ROI sobre capital mide cuánto rinde cada euro que pones de tu bolsillo. Con hipoteca, el capital invertido
          baja, pero la cuota también reduce el cash flow: si el interés es alto, el apalancamiento puede empeorar la
          rentabilidad en lugar de mejorarla.
        </p>
        <h2>Qué incluye el cálculo</h2>
        <ul>
          <li>ITP según la comunidad autónoma seleccionada.</li>
          <li>Gastos de cierre estimados: 1 % del precio más 300 €.</li>
          <li>Provisión del 18 % de la renta para IBI, comunidad, seguro, mantenimiento y vacíos.</li>
          <li>Cuota de hipoteca a 25 años con el interés indicado.</li>
        </ul>
      </Prose>
      <RelatedLinks
        links={[
          { href: "/guias/rentabilidad/rentabilidad-bruta-vs-neta", title: "Rentabilidad bruta vs neta" },
          { href: "/herramientas/calculadora-itp", title: "Calculadora de ITP" },
          { href: "/metodologia", title: "Metodología" },
        ]}
      />
      <FinalCta />
    </>
  );
}
