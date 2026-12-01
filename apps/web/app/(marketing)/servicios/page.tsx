import { FinalCta } from "@/components/marketing/FinalCta";
import { PageHero } from "@/components/marketing/PageHero";
import { ServicesSection } from "@/components/marketing/ServicesSection";
import { loadOpportunities } from "@/lib/marketing/snapshot";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export const metadata = pageMetadata({
  title: "Servicios para invertir en vivienda con datos",
  description:
    "Escaparate de oportunidades, radar por zona, calculadora, alquiler por habitaciones, análisis con IA, alertas y valoración notarial.",
  path: "/servicios",
});

export default async function ServiciosPage() {
  const cards = await loadOpportunities({ priceMax: 350_000, limit: 12, perCity: 2 });
  return (
    <>
      <PageHero
        eyebrow="Servicios"
        title="Servicios de Radar Inversión para invertir con datos"
        intro="Siete herramientas que cubren el recorrido completo: encontrar, valorar, calcular y vigilar."
        crumbs={[{ name: "Servicios", path: "/servicios" }]}
        updated="29 de noviembre de 2026"
      />
      <ServicesSection cards={cards} limit={7} heading={false} />
      <FinalCta />
    </>
  );
}
