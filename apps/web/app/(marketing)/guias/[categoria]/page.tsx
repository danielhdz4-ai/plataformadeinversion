import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionShell } from "@/components/ui/SectionShell";
import { FinalCta } from "@/components/marketing/FinalCta";
import { PageHero } from "@/components/marketing/PageHero";
import { GUIDES, GUIDE_CATEGORIES, guideHref } from "@/lib/marketing/guides";
import { pageMetadata } from "@/lib/seo";

type Params = { categoria: string };

export function generateStaticParams(): Params[] {
  return Object.keys(GUIDE_CATEGORIES)
    .filter((c) => GUIDES.some((g) => g.category === c))
    .map((categoria) => ({ categoria }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { categoria } = await params;
  const cat = GUIDE_CATEGORIES[categoria];
  if (!cat) return {};
  return pageMetadata({
    title: `Guías de ${cat.name.toLowerCase()} inmobiliaria`,
    description: cat.description,
    path: `/guias/${categoria}`,
  });
}

export default async function CategoriaPage({ params }: { params: Promise<Params> }) {
  const { categoria } = await params;
  const cat = GUIDE_CATEGORIES[categoria];
  const items = GUIDES.filter((g) => g.category === categoria);
  if (!cat || items.length === 0) notFound();
  return (
    <>
      <PageHero
        eyebrow="Guías"
        title={`Guías de ${cat.name.toLowerCase()} inmobiliaria`}
        intro={cat.description}
        crumbs={[
          { name: "Guías", path: "/guias" },
          { name: cat.name, path: `/guias/${categoria}` },
        ]}
      />
      <SectionShell variant="light" labelledBy="cat-list">
        <h2 id="cat-list" className="sr-only">
          Guías de {cat.name}
        </h2>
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
      </SectionShell>
      <FinalCta />
    </>
  );
}
