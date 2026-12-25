import { Disclaimer } from "@/components/marketing/Disclaimer";
import { FinalCta } from "@/components/marketing/FinalCta";
import { JsonLd } from "@/components/marketing/JsonLd";
import { PageHero } from "@/components/marketing/PageHero";
import { RelatedLinks } from "@/components/marketing/RelatedLinks";
import { breadcrumbLd } from "@/lib/seo";
import { collectionPageLd } from "@/lib/seo/programmatic/collection-ld";
import Link from "next/link";

export type ProvinceHubProps = {
  provinceName: string;
  provinciaSlug: string;
  municipalities: {
    slug: string;
    name: string;
    count: number;
    avgDiscount: number | null;
    avgRoi: number | null;
    path: string;
  }[];
  indexable: boolean;
  bankRelatedLinks?: { href: string; title: string }[];
};

export function ProgrammaticProvinceHub(props: ProvinceHubProps) {
  const path = `/oportunidades/${props.provinciaSlug}`;
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Oportunidades", path: "/oportunidades" },
            { name: props.provinceName, path },
          ]),
          collectionPageLd({
            name: `Oportunidades en ${props.provinceName}`,
            path,
            description: `Ranking de municipios con oportunidades verificadas en ${props.provinceName}.`,
            items: [],
          }),
        ]}
      />
      <PageHero
        eyebrow={`Oportunidades · ${props.provinceName}`}
        title={`Oportunidades inmobiliarias en ${props.provinceName}`}
        intro={`Hub provincial con datos del escaparate verificado del radar: municipios ordenados por stock navegable, descuento medio y ROI neto medio.`}
        crumbs={[
          { name: "Oportunidades", path: "/oportunidades" },
          { name: props.provinceName, path },
        ]}
      />
      <section className="ds ds-light border-t border-line py-14">
        <div className="mx-auto max-w-[960px] px-5 sm:px-8">
          <div className="overflow-x-auto rounded-2xl border border-line">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="bg-surface text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Municipio</th>
                  <th className="px-4 py-3 font-medium tabular-nums">Verificados</th>
                  <th className="px-4 py-3 font-medium tabular-nums">Descuento medio</th>
                  <th className="px-4 py-3 font-medium tabular-nums">ROI neto medio</th>
                </tr>
              </thead>
              <tbody>
                {props.municipalities.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-ink-muted">
                      Todavía no hay municipios con al menos cinco inmuebles verificados en el escaparate
                      de esta provincia. Vuelve en unos días: el radar se actualiza a diario.
                    </td>
                  </tr>
                ) : null}
                {props.municipalities.map((m) => (
                  <tr key={m.slug} className="border-t border-line">
                    <td className="px-4 py-3">
                      <Link href={m.path} className="font-medium text-lime-900 underline-offset-2 hover:underline">
                        {m.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{m.count}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {m.avgDiscount != null
                        ? `${m.avgDiscount.toLocaleString("es-ES", { maximumFractionDigits: 1 })} %`
                        : null}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {m.avgRoi != null
                        ? `${m.avgRoi.toLocaleString("es-ES", { maximumFractionDigits: 1 })} %`
                        : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      {props.bankRelatedLinks && props.bankRelatedLinks.length > 0 ? (
        <RelatedLinks title="Otros listados" variant="dark" links={props.bankRelatedLinks} />
      ) : null}
      <Disclaimer short className="mx-auto max-w-[720px] px-5 py-8" />
      <FinalCta />
    </>
  );
}