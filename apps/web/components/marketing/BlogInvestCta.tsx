import Link from "next/link";

type Props = {
  compact?: boolean;
};

export function BlogInvestCta({ compact = false }: Props) {
  return (
    <aside
      className={`relative overflow-hidden rounded-2xl border border-[var(--ds-accent-line)] bg-gradient-to-br from-[var(--ds-raised)] to-[var(--ds-deep)] text-[var(--ds-ink)] shadow-lg ${
        compact ? "my-8 p-5 md:p-6" : "my-12 p-6 md:p-10"
      }`}
    >
      <div
        className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-[var(--ds-accent)] opacity-10 blur-3xl"
        aria-hidden
      />
      <p className="text-xs font-bold uppercase tracking-wider text-[var(--ds-accent)]">Radar Inversión</p>
      <h2 className={`mt-2 font-heading font-semibold leading-tight ${compact ? "text-lg" : "text-xl md:text-2xl"}`}>
        Encuentra inmuebles con descuento y rentabilidad real
      </h2>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--ds-mute)] md:text-base">
        Cruza miles de anuncios con datos del Notariado, renta estimada y score de oportunidad. Escanea tu barrio, filtra
        por ROI o explora el mapa de España.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link
          href="/app/oportunidades"
          className="inline-flex items-center justify-center rounded-xl bg-[var(--ds-accent)] px-5 py-2.5 text-sm font-semibold text-[var(--ds-ink-inverse)] transition hover:opacity-90"
        >
          Ver oportunidades →
        </Link>
        <Link
          href="/app/explorar"
          className="inline-flex items-center justify-center rounded-xl border border-[var(--ds-line-strong)] bg-[var(--ds-surface)] px-5 py-2.5 text-sm font-semibold transition hover:border-[var(--ds-accent-line)]"
        >
          Explorar en mapa
        </Link>
        <Link
          href="/blog/que-es-radar-inversion"
          className="inline-flex items-center justify-center px-2 py-2.5 text-sm font-medium text-[var(--ds-accent)] underline-offset-2 hover:underline"
        >
          Qué es Radar Inversión
        </Link>
        <Link
          href="/registro"
          className="inline-flex items-center justify-center px-2 py-2.5 text-sm font-medium text-[var(--ds-mute)] underline-offset-2 hover:underline"
        >
          Crear cuenta gratis
        </Link>
      </div>
    </aside>
  );
}