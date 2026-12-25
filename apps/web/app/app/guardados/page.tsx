"use client";

import { AppScrollPage } from "@/components/app/AppScrollPage";
import {
  ListingFiltersPanel,
  type ListingSort,
} from "@/components/filters/ListingFiltersPanel";
import { SaveListingButton } from "@/components/listings/SaveListingButton";
import { decodeListingTitle } from "@/lib/decode-html";
import { applyListingViewPipeline } from "@/lib/listing/apply-opportunity-view";
import { useListingSummaries } from "@/lib/listing/use-listing-summaries";
import type { ScanRunFilters } from "@/lib/scan/bedroom-filter";
import { defaultListingFilters } from "@/lib/scan/listing-filter-defaults";
import { portalBadge } from "@/lib/portals";
import { ZoneWatchesPanel } from "@/components/zone/ZoneWatchesPanel";
import { AppEmptyState, AppPillButton } from "@/components/ui/AppPage";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

type SavedListing = {
  id: string;
  title: string | null;
  price: number | null;
  source_url: string | null;
  source_portal?: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  sqm?: number | null;
  city?: string | null;
  status?: string | null;
  listing_investment?:
    | { rent_est: number | null; rent_confidence: string | null; roi_gross: number | null }
    | { rent_est: number | null; rent_confidence: string | null; roi_gross: number | null }[]
    | null;
};

type Saved = {
  id: string;
  listingId: string;
  listing: SavedListing | null;
  unavailable: boolean;
};

function invRow(listing: SavedListing) {
  const inv = Array.isArray(listing.listing_investment)
    ? listing.listing_investment[0]
    : listing.listing_investment;
  return inv;
}

export default function GuardadosPage() {
  const [items, setItems] = useState<Saved[]>([]);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [filters, setFilters] = useState<ScanRunFilters>(() => defaultListingFilters());
  const [sort, setSort] = useState<ListingSort>("score_desc");

  const reload = useCallback(() => {
    return fetch("/api/saved")
      .then((r) => {
        if (r.status === 401) {
          setNeedsAuth(true);
          return null;
        }
        return r.json();
      })
      .then((d) => {
        if (d) setItems(d.items ?? []);
      });
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const activeItems = useMemo(() => items.filter((s) => !s.unavailable && s.listing), [items]);
  const unavailableItems = useMemo(() => items.filter((s) => s.unavailable), [items]);

  const listingIds = useMemo(
    () => activeItems.map((s) => s.listingId).slice(0, 55),
    [activeItems]
  );
  const { summaries } = useListingSummaries(listingIds, { mode: "whole" });

  const filtered = useMemo(() => {
    const rows = activeItems.map((s) => {
      const l = s.listing!;
      const inv = invRow(l);
      return {
        ...l,
        id: s.listingId,
        price: l.price ?? 0,
        sqm: l.sqm,
        bedrooms: l.bedrooms,
        bathrooms: l.bathrooms,
        source_portal: l.source_portal,
        title: l.title ?? "Inmueble guardado",
        sourceUrl: l.source_url ?? "",
        roi: inv?.roi_gross ?? null,
        rentConfidence: inv?.rent_confidence,
      };
    });
    return applyListingViewPipeline(rows, filters, sort, summaries);
  }, [activeItems, filters, sort, summaries]);

  return (
    <AppScrollPage>
      <h1 className="text-2xl font-semibold text-ink">Guardados</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Oportunidades que marcaste — filtra como en Explorar y Scan.
      </p>

      <ZoneWatchesPanel />

      {needsAuth && (
        <p className="mt-6 rounded-xl border border-line bg-surface p-4 text-sm text-ink-muted">
          <Link href="/iniciar-sesion" className="font-medium underline">
            Inicia sesión
          </Link>{" "}
          para ver y sincronizar tus guardados.
        </p>
      )}

      {!needsAuth && activeItems.length > 0 && (
        <div className="mt-6 max-w-xl">
          <ListingFiltersPanel
            compact
            filters={filters}
            onChange={setFilters}
            sort={sort}
            onSortChange={setSort}
            matchedCount={filtered.length}
            totalCount={activeItems.length}
            onReset={() => {
              setFilters(defaultListingFilters());
              setSort("score_desc");
            }}
          />
        </div>
      )}

      {!needsAuth && items.length === 0 && (
        <AppEmptyState
          title="Aún no has guardado oportunidades"
          description="Usa «Guardar» en una tarjeta o en la ficha y aparecerán aquí, con los mismos filtros que en Explorar."
          action={<AppPillButton href="/app/oportunidades">Ir a Oportunidades</AppPillButton>}
        />
      )}

      {!needsAuth && activeItems.length > 0 && filtered.length === 0 && (
        <p className="mt-4 text-sm text-lime-900">Ningún guardado activo cumple los filtros actuales.</p>
      )}

      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {filtered.map((l) => (
          <li
            key={l.id}
            className="flex flex-col justify-between rounded-xl border border-line bg-surface p-4 shadow-sm"
          >
            <div>
              <p className="text-[10px] font-medium uppercase tracking-wide text-ink-muted">
                {portalBadge(l.source_portal ?? null).name}
                {l.city ? ` · ${l.city}` : ""}
              </p>
              <h2 className="line-clamp-2 font-medium capitalize text-ink">
                {decodeListingTitle(l.title)}
              </h2>
              <p className="mt-2 text-lg font-bold tabular-nums text-ink">
                {l.price.toLocaleString("es-ES")} €
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {l.bedrooms != null ? `${l.bedrooms} hab.` : "—"}
                {l.sqm != null ? ` · ${l.sqm} m²` : ""}
                {l.roi != null ? ` · ROI ${l.roi.toFixed(1)} %` : ""}
              </p>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Link
                href={`/app/listings/${l.id}`}
                className="rounded-md bg-raised px-3 py-1.5 text-xs font-medium text-white"
              >
                Ver ficha
              </Link>
              {l.sourceUrl ? (
                <a
                  href={l.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-medium text-ink-muted underline"
                >
                  Anuncio original
                </a>
              ) : null}
              <SaveListingButton listingId={l.id} compact className="ml-auto" />
            </div>
          </li>
        ))}
      </ul>

      {!needsAuth && unavailableItems.length > 0 ? (
        <section className="mt-10" aria-labelledby="guardados-retirados">
          <h2 id="guardados-retirados" className="text-lg font-semibold text-ink">
            Ya no disponibles
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Retirados del radar (vendidos, archivados o fuera de vitrina). Puedes quitarlos de tu lista.
          </p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {unavailableItems.map((s) => {
              const l = s.listing;
              const title = l?.title ? decodeListingTitle(l.title) : "Inmueble guardado";
              const price = l?.price;
              return (
                <li
                  key={s.id}
                  className="flex flex-col justify-between rounded-xl border border-dashed border-line bg-surface/80 p-4 opacity-90"
                >
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-wide text-amber-800">
                      Ya no disponible
                    </p>
                    <h3 className="mt-1 line-clamp-2 font-medium text-ink-muted">{title}</h3>
                    {price != null ? (
                      <p className="mt-2 text-sm tabular-nums text-ink-muted">
                        Último precio visto: {price.toLocaleString("es-ES")} €
                      </p>
                    ) : null}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {l?.source_url ? (
                      <a
                        href={l.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-ink-muted underline"
                      >
                        Probar en portal
                      </a>
                    ) : null}
                    <SaveListingButton
                      listingId={s.listingId}
                      compact
                      className="ml-auto"
                      onToggled={() => void reload()}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </AppScrollPage>
  );
}