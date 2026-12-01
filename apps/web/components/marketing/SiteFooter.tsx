import Link from "next/link";
import { BrandLogoStacked } from "@/components/brand/BrandLockup";
import { LEGAL, RISK_NOTICE } from "@/lib/legal-config";
import { FOOTER_COLUMNS } from "@/lib/marketing/nav";

export function SiteFooter() {
  return (
    <footer className="ds ds-dark border-t border-[var(--ds-line)] pb-10 pt-16">
      <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_2fr]">
          <div>
            <BrandLogoStacked width={150} />
            <p className="mt-6 max-w-xs text-sm leading-relaxed text-[var(--ds-mute)]">
              Radar de oportunidades inmobiliarias de inversión en España, con datos oficiales y score explicable.
            </p>
            <a
              href={`mailto:${LEGAL.email}`}
              className="mt-5 inline-block text-sm text-white underline decoration-white/30 underline-offset-4 hover:decoration-lime-300"
            >
              {LEGAL.email}
            </a>
          </div>
          <nav aria-label="Pie de página" className="grid grid-cols-2 gap-10 sm:grid-cols-4">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title}>
                <h2 className="mb-4 text-xs font-medium tracking-[0.14em] text-white/50 uppercase">{col.title}</h2>
                <ul className="space-y-2.5">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="text-sm text-white/80 transition-colors hover:text-white">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-14 border-t border-[var(--ds-line)] pt-6">
          <p className="max-w-4xl text-xs leading-relaxed text-[var(--ds-mute)]">{RISK_NOTICE}</p>
          <p className="mt-4 text-xs text-[var(--ds-mute)]">© {new Date().getFullYear()} {LEGAL.brand}. Todos los derechos reservados.</p>
        </div>
      </div>
    </footer>
  );
}
