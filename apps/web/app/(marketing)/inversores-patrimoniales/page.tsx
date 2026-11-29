import { PageHero } from "@/components/marketing/PageHero";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { SectionShell } from "@/components/ui/SectionShell";
import { InvestorLeadForm } from "@/components/vender/InvestorLeadForm";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Inversores patrimoniales | Radar Inversión",
  description:
    "Registra tu interés como inversor patrimonial en Barcelona. Activos confidenciales: solares, locales, naves y viviendas. Sin cifras de red inventadas.",
  path: "/inversores-patrimoniales",
  absoluteTitle: true,
  ogImageId: "naves-logisticas-aerea",
});

export default function InversoresPage() {
  return (
    <>
      <PageHero
        eyebrow="Red confidencial"
        title="Inversores patrimoniales"
        intro="Si buscas solares, locales, naves o viviendas con ticket y criterio definidos, déjanos tu perfil. Presentamos oportunidades en formato ficha ciega cuando encajan."
        crumbs={[{ name: "Inversores patrimoniales", path: "/inversores-patrimoniales" }]}
        updated="29 de noviembre de 2026"
      />
      <SectionShell variant="light" labelledBy="form-inv">
        <div className="mx-auto mb-10 max-w-3xl">
          <ImageSlot id="naves-logisticas-aerea" ratio="21/9" overlay={55} />
        </div>
        <div className="mx-auto max-w-xl">
          <h2 id="form-inv" className="sr-only">
            Formulario de alta
          </h2>
          <InvestorLeadForm sourcePage="/inversores-patrimoniales" />
        </div>
      </SectionShell>
    </>
  );
}