import Link from "next/link";
import { SectionShell } from "@/components/ui/SectionShell";
import { FinalCta } from "@/components/marketing/FinalCta";
import { PageHero } from "@/components/marketing/PageHero";
import { GUIDES, GUIDE_CATEGORIES, guideHref } from "@/lib/marketing/guides";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Guías para invertir en vivienda en España",
  description:
    "Guías prácticas sobre rentabilidad, fiscalidad, compra, alquiler y financiación para invertir en vivienda con criterio.",
  path: "/guias",
});

export default function GuiasPage() {
  return (
    <>
      <PageHero
        eyebrow="Guías"
        title="Guías para invertir en vivienda con criterio"
        intro="Explicaciones claras, con números, sobre lo que necesitas saber antes de comprar para alquilar."
        crumbs={[{ name: "Guías", path: "/guias" }]}
        updated="29 de noviembre de 2026"
      />
      <SectionShell variant="light" labelledBy="guides-title">
        <h2 id="guides-title" className="sr-only">
          Todas las guías
        </h2>
        <div className="space-y-16">
          {Object.entries(GUIDE_CATEGORIES).map(([slug, cat]) => {
            const items = GUIDES.filter((g) => g.category === slug);
            if (items.length === 0) return null;
            return (
              <div key={slug}>
                <h3 className="font-heading text-title font-medium">
                  <Link href={`/guias/${slug}`} className="hover:underline underline-offset-4">
                    {cat.name}
                  </Link>
                </h3>
                <p className="mt-2 mb-6 max-w-xl text-sm text-[var(--ds-mute)]">{cat.description}</p>
                <ul className="grid gap-5 md:grid-cols-3">
                  {items.map((g) => (
                    <li key={g.slug}>
                      <Link
                        href={guideHref(g)}
                        className="block h-full rounded-tile border border-[var(--ds-line-strong)] bg-[var(--ds-surface)] p-5 transition-colors hover:border-[var(--ds-accent-line)]"
                      >
                        <span className="font-heading font-medium">{g.title}</span>
                        <span className="mt-2 block text-sm text-[var(--ds-mute)]">{g.description}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </SectionShell>
      <FinalCta />
    </>
  );
}
