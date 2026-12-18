import { FaqSection } from "@/components/marketing/FaqSection";
import { FinalCta } from "@/components/marketing/FinalCta";
import { JsonLd } from "@/components/marketing/JsonLd";
import { PageHero } from "@/components/marketing/PageHero";
import { PricingSection } from "@/components/marketing/PricingSection";
import { RelatedLinks } from "@/components/marketing/RelatedLinks";
import { FAQS } from "@/lib/marketing/copy";
import { pageMetadata, softwareApplicationLd } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Precios: planes Gratis, Starter y Plus",
  description:
    "Planes de Radar Inversión: Gratis (0 €), Starter (29 €/mes) y Plus (39 €/mes). Compara límites y funcionalidades; cancela cuando quieras.",
  path: "/precios",
});

export default function PreciosPage() {
  const pricingFaqs = FAQS.filter((f) => /Starter|cancelar|gratis/i.test(f.q));
  return (
    <>
      <JsonLd data={softwareApplicationLd()} />
      <PageHero
        eyebrow="Precios"
        title="Planes y precios de Radar Inversión"
        intro="Empieza gratis. Cuando quieras, pasa a Starter o Plus con suscripción mensual por tarjeta (Stripe), sin permanencia."
        crumbs={[{ name: "Precios", path: "/precios" }]}
        updated="18 de diciembre de 2026"
      />
      <PricingSection heading={false} withTable />
      <FaqSection items={pricingFaqs} variant="dark" />
      <RelatedLinks
        links={[
          { href: "/como-funciona", title: "Cómo funciona" },
          { href: "/servicios", title: "Servicios" },
          { href: "/legal/terminos", title: "Términos y cancelación" },
        ]}
      />
      <FinalCta />
    </>
  );
}
