import type { CanonicalCatalogStats } from "@/lib/catalog/canonical-stats";

/** Cifras canónicas (RPC catalog_stats) — misma fuente que /api/opportunities/count. */
export function HomeCatalogStats({ catalog }: { catalog: CanonicalCatalogStats | null }) {
  if (!catalog) return null;
  const vitrina =
    catalog.opportunitiesQualified > 0 ? catalog.opportunitiesQualified : null;

  return (
    <section className="ds ds-dark border-t border-white/10 py-8">
      <div className="mx-auto grid max-w-[1280px] gap-4 px-5 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/50">Con análisis de motor</p>
          <p className="mt-1 font-heading text-2xl text-white">
            {catalog.withAnalysis.toLocaleString("es-ES")}
          </p>
          <p className="mt-1 text-xs text-white/55">Anuncios con score y valoración v2 calculados.</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/50">Activos en venta</p>
          <p className="mt-1 font-heading text-2xl text-white">
            {catalog.saleActiveTotal.toLocaleString("es-ES")}
          </p>
          <p className="mt-1 text-xs text-white/55">Inventario nacional en el radar (todos los portales).</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/50">Descuento verificado</p>
          <p className="mt-1 font-heading text-2xl text-lime-300">
            {catalog.verifiedDiscount.toLocaleString("es-ES")}
          </p>
          <p className="mt-1 text-xs text-white/55">Con confianza A/B y controles de publicación.</p>
        </div>
        {vitrina != null ? (
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/50">
              Vitrina verificada hoy
            </p>
            <p className="mt-1 font-heading text-2xl text-white">{vitrina.toLocaleString("es-ES")}</p>
            <p className="mt-1 text-xs text-white/55">Oportunidades navegables en la app (mismo feed que Oportunidades).</p>
          </div>
        ) : null}
      </div>
    </section>
  );
}