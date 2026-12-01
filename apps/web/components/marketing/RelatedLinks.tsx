import Link from "next/link";
import { SectionShell } from "@/components/ui/SectionShell";

export type RelatedLink = { href: string; title: string; text?: string };

export function RelatedLinks({
  links,
  title = "Relacionado",
  variant = "light",
}: {
  links: RelatedLink[];
  title?: string;
  variant?: "dark" | "light";
}) {
  if (links.length === 0) return null;
  return (
    <SectionShell variant={variant} className="!py-14 md:!py-20" labelledBy="related-title">
      <h2 id="related-title" className="mb-8 font-heading text-title font-medium">
        {title}
      </h2>
      <ul className="grid gap-5 md:grid-cols-3">
        {links.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className="group block h-full rounded-tile border border-[var(--ds-line-strong)] bg-[var(--ds-surface)] p-5 transition-colors hover:border-[var(--ds-accent-line)]"
            >
              <span className="flex items-center justify-between gap-3 font-heading font-medium">
                {l.title}
                <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">
                  ›
                </span>
              </span>
              {l.text ? <span className="mt-2 block text-sm text-[var(--ds-mute)]">{l.text}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}
