import Link from "next/link";
import type { ReactNode } from "react";
import { SectionShell } from "@/components/ui/SectionShell";
import { breadcrumbLd } from "@/lib/seo";
import { JsonLd } from "./JsonLd";
import { Reveal } from "./Reveal";

export type Crumb = { name: string; path: string };

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: "Inicio", path: "/" }, ...items])} />
      <nav aria-label="Migas de pan" className="mb-8 text-xs text-[var(--ds-mute)]">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/" className="hover:text-white">
              Inicio
            </Link>
          </li>
          {items.map((c, i) => (
            <li key={c.path} className="flex items-center gap-2">
              <span aria-hidden="true">/</span>
              {i === items.length - 1 ? (
                <span aria-current="page" className="text-white/80">
                  {c.name}
                </span>
              ) : (
                <Link href={c.path} className="hover:text-white">
                  {c.name}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}

/** Cabecera de páginas interiores: migas, H1 con la palabra clave principal y fecha de actualización. */
export function PageHero({
  eyebrow,
  title,
  intro,
  crumbs,
  updated,
  children,
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
  crumbs: Crumb[];
  updated?: string;
  children?: ReactNode;
}) {
  return (
    <SectionShell variant="dark" className="!pb-14 !pt-36 md:!pt-44 md:!pb-20" labelledBy="page-title">
      <Breadcrumbs items={crumbs} />
      <Reveal>
        {eyebrow ? (
          <p className="mb-4 text-xs tracking-[0.14em] text-[var(--ds-mute)] uppercase">{eyebrow}</p>
        ) : null}
        <h1 id="page-title" className="max-w-4xl font-heading text-headline font-light [text-wrap:balance]">
          {title}
        </h1>
        {intro ? <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/70">{intro}</p> : null}
        {updated ? (
          <p className="mt-6 text-xs text-[var(--ds-mute)]">Última actualización: {updated}</p>
        ) : null}
        {children}
      </Reveal>
    </SectionShell>
  );
}
