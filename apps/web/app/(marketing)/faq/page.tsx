import { FaqSection } from "@/components/marketing/FaqSection";
import { FinalCta } from "@/components/marketing/FinalCta";
import { PageHero } from "@/components/marketing/PageHero";
import { RelatedLinks } from "@/components/marketing/RelatedLinks";
import { FAQS } from "@/lib/marketing/copy";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Preguntas frecuentes sobre Radar Inversión",
  description:
    "Respuestas sobre el score, los datos, la cobertura, los planes Starter y Plus, la cancelación y por qué no es asesoramiento financiero.",
  path: "/faq",
});

export default function FaqPage() {
  return (
    <>
      <PageHero
        eyebrow="FAQ"
        title="Preguntas frecuentes sobre Radar Inversión"
        intro="Lo que más nos preguntan sobre el score, los datos y los planes."
        crumbs={[{ name: "Preguntas frecuentes", path: "/faq" }]}
        updated="29 de noviembre de 2026"
      />
      <FaqSection items={FAQS} variant="light" heading={false} />
      <RelatedLinks
        variant="dark"
        links={[
          { href: "/metodologia", title: "Metodología" },
          { href: "/precios", title: "Planes y precios" },
          { href: "/contacto", title: "Contacto" },
        ]}
      />
      <FinalCta />
    </>
  );
}
