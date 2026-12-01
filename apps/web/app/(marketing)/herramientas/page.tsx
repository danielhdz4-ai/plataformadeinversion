import Link from "next/link";
import { SectionShell } from "@/components/ui/SectionShell";
import { FinalCta } from "@/components/marketing/FinalCta";
import { PageHero } from "@/components/marketing/PageHero";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Herramientas gratis para invertir en vivienda",
  description:
    "Calculadora de rentabilidad de alquiler, calculadora de ITP por comunidad y calculadora de gastos de compra. Gratis y sin registro.",
  path: "/herramientas",
});

const TOOLS = [
  {
    href: "/herramientas/calculadora-rentabilidad-alquiler",
    title: "Calculadora de rentabilidad de alquiler",
    text: "Compara el ROI con y sin hipoteca a partir del precio, la renta y el tipo de interés.",
  },
  {
    href: "/herramientas/calculadora-itp",
    title: "Calculadora de ITP por comunidad",
    text: "Calcula el impuesto de transmisiones patrimoniales según la comunidad autónoma.",
  },
  {
    href: "/herramientas/calculadora-gastos-compra",
    title: "Calculadora de gastos de compra",
    text: "Suma ITP, notaría, registro y gestoría para conocer el coste real de comprar.",
  },
];

export default function HerramientasPage() {
  return (
    <>
      <PageHero
        eyebrow="Herramientas"
        title="Herramientas gratis para calcular tu inversión"
        intro="Cálculos transparentes, sin registro, con la misma base que usa la plataforma."
        crumbs={[{ name: "Herramientas", path: "/herramientas" }]}
        updated="29 de noviembre de 2026"
      />
      <SectionShell variant="light" labelledBy="tools-title">
        <h2 id="tools-title" className="sr-only">
          Listado de herramientas
        </h2>
        <ul className="grid gap-6 md:grid-cols-3">
          {TOOLS.map((t) => (
            <li key={t.href}>
              <Link
                href={t.href}
                className="group block h-full rounded-tile border border-[var(--ds-line-strong)] bg-[var(--ds-surface)] p-6 transition-colors hover:border-[var(--ds-accent-line)]"
              >
                <span className="font-heading text-lg font-medium">{t.title}</span>
                <span className="mt-3 block text-sm text-[var(--ds-mute)]">{t.text}</span>
                <span className="mt-5 inline-block text-sm underline underline-offset-4">Abrir herramienta</span>
              </Link>
            </li>
          ))}
        </ul>
      </SectionShell>
      <FinalCta />
    </>
  );
}
