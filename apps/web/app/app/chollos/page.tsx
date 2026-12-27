"use client";

import { ListingQuickView } from "@/components/listings/ListingQuickView";
import type { SidePanelListing } from "@/components/listings/ListingDetailSidePanel";
import type { ListingSort } from "@/components/filters/ListingFiltersPanel";
import { CholloQuickChips } from "@/components/chollos/CholloQuickChips";
import { OpportunityFeedSkeleton } from "@/components/oportunidades/OpportunityFeedSkeleton";
import { OpportunityFeedToolbar } from "@/components/oportunidades/OpportunityFeedToolbar";
import { RadarOpportunityCard } from "@/components/oportunidades/RadarOpportunityCard";
import { RadarOpportunityListRow } from "@/components/oportunidades/RadarOpportunityListRow";
import { RoiScanMap } from "@/components/map/RoiScanMapLazy";
import { applyChollosViewPipeline } from "@/lib/chollos/apply-chollos-view";
import {
  CHOLLOS_PRICE_MAX_DEFAULT,
  CHOLLOS_PRICE_MIN_DEFAULT,
  type CholloStrategy,
} from "@/lib/chollos/chollos-qualify";
import type { GeocodeHit } from "@/lib/map/geocode-spain";
import { cpFromGeocodeLabel } from "@/lib/map/geocode-spain";
import { radiusFromBbox } from "@/lib/map/cp-zone-stock";
import { defaultListingFilters } from "@/lib/scan/listing-filter-defaults";
import type { ScanRunFilters } from "@/lib/scan/bedroom-filter";
import { filtersToUrlSearchParams, mergeUrlFiltersInto, oportunidadesHrefFromFilters } from "@/lib/filters/url-sync";
import { decodeListingTitle } from "@/lib/decode-html";
import { PaywallCard } from "@/components/platform/PaywallCard";
import { markOnboardingStep } from "@/lib/platform/mark-onboarding-step";
import { withShowcaseTeasers } from "@/lib/platform/showcase-teaser";
import { useEntitlements } from "@/lib/ui/use-entitlements";
import { InlineProgress } from "@/components/ui/AnalysisProgress";
import { useListingSummaries } from "@/lib/listing/use-listing-summaries";
import { AppEmptyState, AppPage, AppPageBody, AppPageHeader, AppPillButton } from "@/components/ui/AppPage";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";

type CholloRow = {
  id: string;
  title: string | null;
  city: string | null;
  postalCode: string | null;
  price: number;
  sqm: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  sourcePortal: string | null;
  sourceUrl: string | null;
  thumbnailUrl: string | null;
  scrapedAt: string | null;
  lng?: number | null;
  lat?: number | null;
  roi: number | null;
  rentEst: number | null;
  rentConfidence?: string | null;
  score?: number | null;
  cholloScore?: number | null;
  discountPct?: number | null;
  pricePerSqm?: number | null;
};

type ViewMode = "grid" | "list" | "map";

const FEED_LIMIT = 100;

type ZoneContext = {
  lat: number;
  lng: number;
  cp: string | null;
  radiusM: number;
  label: string;
  bbox?: [number, number, number, number] | null;
};

function defaultChollosFilters(): ScanRunFilters {
  return {
    ...defaultListingFilters(),
    priceMin: CHOLLOS_PRICE_MIN_DEFAULT,
    priceMax: CHOLLOS_PRICE_MAX_DEFAULT,
    minDiscountPct: 0,
    minOpportunityScore: 0,
    minRoiGross: 0,
    onlyWithRoi: false,
    maxScrapedAgeDays: 60,
  };
}

function parseStrategy(raw: string | null): CholloStrategy {
  if (raw === "rent" || raw === "flip") return raw;
  return "any";
}

function ChollosPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const ent = useEntitlements();
  const [items, setItems] = useState<CholloRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [totalQualified, setTotalQualified] = useState(0);
  const [hiddenByPlan, setHiddenByPlan] = useState(0);
  const [feedCursor, setFeedCursor] = useState<string | null>(null);
  const [hasMoreFeed, setHasMoreFeed] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [locationQuery, setLocationQuery] = useState("");
  const [activeCp, setActiveCp] = useState<string | null>(null);
  const [zone, setZone] = useState<ZoneContext | null>(null);
  const [filters, setFilters] = useState<ScanRunFilters>(() => defaultChollosFilters());
  const [strategy, setStrategy] = useState<CholloStrategy>("any");
  const [sort, setSort] = useState<ListingSort>("price_asc");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const filtersUrlReady = useRef(false);

  useEffect(() => {
    if (!ent.loading && ent.loggedIn) markOnboardingStep("explore");
  }, [ent.loading, ent.loggedIn]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setFilters(mergeUrlFiltersInto(defaultChollosFilters(), params));
    setStrategy(parseStrategy(params.get("strategy")));
    const sortParam = params.get("sort");
    if (
      sortParam === "price_asc" ||
      sortParam === "price_desc" ||
      sortParam === "sqm_desc" ||
      sortParam === "roi_desc" ||
      sortParam === "newest" ||
      sortParam === "price_sqm_asc" ||
      sortParam === "score_desc"
    ) {
      setSort(sortParam);
    }
    const vm = params.get("view");
    if (vm === "grid" || vm === "list" || vm === "map") setViewMode(vm);
    const listing = params.get("listing");
    if (listing) setSelected(listing);
    filtersUrlReady.current = true;
  }, []);

  useEffect(() => {
    if (!filtersUrlReady.current) return;
    const fp = filtersToUrlSearchParams(filters);
    fp.set("sort", sort);
    fp.set("strategy", strategy);
    if (viewMode !== "grid") fp.set("view", viewMode);
    if (activeCp) fp.set("cp", activeCp);
    if (selected) fp.set("listing", selected);
    router.replace(`/app/chollos?${fp.toString()}`, { scroll: false });
  }, [filters, sort, strategy, viewMode, activeCp, selected, router]);

  const feedQuery = useCallback(
    (cp?: string | null, opts?: { cursor?: string | null }) => {
      const params = new URLSearchParams({
        limit: String(FEED_LIMIT),
        strategy,
        priceMin: String(filters.priceMin ?? CHOLLOS_PRICE_MIN_DEFAULT),
        priceMax: String(filters.priceMax ?? CHOLLOS_PRICE_MAX_DEFAULT),
      });
      const fp = filtersToUrlSearchParams(filters);
      fp.forEach((value, key) => {
        if (!["sort", "view", "listing", "cp", "strategy"].includes(key)) {
          params.set(key, value);
        }
      });
      if (opts?.cursor) params.set("cursor", opts.cursor);
      if (cp?.length === 5) params.set("cp", cp);
      if (viewMode === "map") params.set("pins", "1");
      return params;
    },
    [strategy, filters, viewMode]
  );

  const loadFeed = useCallback(
    async (cp?: string | null, opts?: { cursor?: string | null; append?: boolean }) => {
      const append = opts?.append === true;
      if (append) setLoadingMore(true);
      else {
        setLoading(true);
        setLoadError(null);
      }
      try {
        const res = await fetch(`/api/chollos?${feedQuery(cp, opts).toString()}`);
        const body = (await res.json()) as {
          items?: CholloRow[];
          totalQualified?: number;
          error?: string;
          hiddenByPlan?: number;
          nextCursor?: string | null;
          hasMore?: boolean;
        };
        if (!res.ok) {
          if (!append) {
            setLoadError(body.error ?? "No se pudo cargar chollos");
            setItems([]);
          }
          return;
        }
        const incoming = body.items ?? [];
        if (append) {
          setItems((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            return [...prev, ...incoming.filter((i) => !seen.has(i.id))];
          });
        } else {
          setItems(incoming);
          setFeedCursor(null);
        }
        const nextCur = body.nextCursor ?? null;
        setFeedCursor(nextCur);
        setHasMoreFeed(
          typeof body.hasMore === "boolean" ? body.hasMore : Boolean(nextCur)
        );
        setTotalQualified(body.totalQualified ?? 0);
        setHiddenByPlan(body.hiddenByPlan ?? 0);
      } catch {
        if (!append) {
          setLoadError("Error de red");
          setItems([]);
        }
      } finally {
        if (append) setLoadingMore(false);
        else setLoading(false);
      }
    },
    [feedQuery]
  );

  const loadZoneFeed = useCallback(
    async (z: ZoneContext) => {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await fetch("/api/chollos/zone", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lat: z.lat,
            lng: z.lng,
            cp: z.cp ?? undefined,
            radiusM: z.radiusM,
            cpBbox: z.bbox ?? null,
            limit: FEED_LIMIT,
            strategy,
            priceMin: filters.priceMin ?? CHOLLOS_PRICE_MIN_DEFAULT,
            priceMax: filters.priceMax ?? CHOLLOS_PRICE_MAX_DEFAULT,
            label: z.label,
          }),
        });
        const body = (await res.json()) as { items?: CholloRow[]; totalQualified?: number; error?: string };
        if (!res.ok) {
          setLoadError(body.error ?? "No se pudo cargar la zona");
          setItems([]);
          return;
        }
        setItems(body.items ?? []);
        setTotalQualified(body.totalQualified ?? body.items?.length ?? 0);
      } catch {
        setLoadError("Error de red en la zona");
        setItems([]);
      } finally {
        setLoading(false);
      }
    },
    [strategy, filters.priceMin, filters.priceMax]
  );

  useEffect(() => {
    if (zone) void loadZoneFeed(zone);
    else void loadFeed(activeCp);
  }, [zone, activeCp, loadFeed, loadZoneFeed, strategy, filters.priceMin, filters.priceMax]);

  const listingIds = useMemo(() => {
    const ids = items.slice(0, 40).map((l) => l.id);
    if (selected && !ids.includes(selected)) ids.push(selected);
    return ids;
  }, [items, selected]);
  const { summaries, loading: summariesLoading } = useListingSummaries(listingIds, {
    detailId: selected,
  });

  const relaxedFilters = useMemo(
    (): ScanRunFilters => ({
      ...filters,
      minDiscountPct: 0,
      minOpportunityScore: 0,
      minRoiGross: 0,
      onlyWithRoi: false,
    }),
    [filters]
  );

  const filtered = useMemo(() => {
    const piped = applyChollosViewPipeline(
      items.map((it) => ({
        id: it.id,
        price: it.price,
        sqm: it.sqm,
        bedrooms: it.bedrooms,
        bathrooms: it.bathrooms,
        source_portal: it.sourcePortal,
        roi: it.roi,
        rentConfidence: it.rentConfidence,
      })),
      filters,
      sort,
      summaries
    );
    const order = new Map(piped.map((p, i) => [p.id, i]));
    return items.filter((it) => order.has(it.id)).sort((a, b) => (order.get(a.id)! ?? 0) - (order.get(b.id)! ?? 0));
  }, [items, filters, sort, summaries]);

  const filteredRelaxed = useMemo(() => {
    if (filtered.length > 0) return filtered;
    const piped = applyChollosViewPipeline(
      items.map((it) => ({
        id: it.id,
        price: it.price,
        sqm: it.sqm,
        bedrooms: it.bedrooms,
        bathrooms: it.bathrooms,
        source_portal: it.sourcePortal,
        roi: it.roi,
        rentConfidence: it.rentConfidence,
      })),
      relaxedFilters,
      sort,
      summaries
    );
    const order = new Map(piped.map((p, i) => [p.id, i]));
    return items.filter((it) => order.has(it.id)).sort((a, b) => (order.get(a.id)! ?? 0) - (order.get(b.id)! ?? 0));
  }, [filtered.length, items, relaxedFilters, sort, summaries]);

  const displayItems = useMemo(
    () => withShowcaseTeasers(filtered.length ? filtered : filteredRelaxed, ent.previewMode && !ent.loading),
    [filtered, filteredRelaxed, ent.previewMode, ent.loading]
  );

  const onLocationPick = useCallback((hit: GeocodeHit) => {
    setLocationQuery(hit.label);
    const cp = cpFromGeocodeLabel(hit.label);
    setActiveCp(cp);
    setZone({
      lat: hit.lat,
      lng: hit.lng,
      cp,
      radiusM: radiusFromBbox(hit.bbox, 7500),
      label: hit.label,
      bbox: hit.bbox,
    });
  }, []);

  const returnTo = useMemo(() => {
    const fp = filtersToUrlSearchParams(filters);
    fp.set("sort", sort);
    fp.set("strategy", strategy);
    if (selected) fp.set("listing", selected);
    return `/app/chollos?${fp.toString()}`;
  }, [filters, sort, strategy, selected]);

  const selectedListing = useMemo((): SidePanelListing | null => {
    if (!selected) return null;
    const it = items.find((x) => x.id === selected);
    if (!it) return null;
    return {
      id: it.id,
      title: it.title,
      price: it.price,
      city: it.city,
      sourcePortal: it.sourcePortal,
      thumbnailUrl: it.thumbnailUrl,
      bedrooms: it.bedrooms,
      bathrooms: it.bathrooms,
      sqm: it.sqm,
      roi: it.roi,
      rentEst: it.rentEst,
      sourceUrl: it.sourceUrl,
    };
  }, [selected, items]);

  const roiPins = useMemo(
    () =>
      displayItems
        .filter((l) => l.lng != null && l.lat != null)
        .map((l) => ({
          id: l.id,
          lng: l.lng as number,
          lat: l.lat as number,
          roi: l.roi,
          price: l.price,
          rentEst: l.rentEst,
        })),
    [displayItems]
  );

  if (!ent.loading && !ent.loggedIn) {
    return (
      <AppPage>
        <AppPageBody>
          <PaywallCard
            title="Inicia sesión para ver chollos"
            description="Pisos económicos en toda España para alquilar o reformar. El registro es gratis."
            primaryHref={`/iniciar-sesion?next=${encodeURIComponent("/app/chollos")}`}
            primaryLabel="Iniciar sesión"
            secondaryHref="/registro"
            secondaryLabel="Crear cuenta"
          />
        </AppPageBody>
      </AppPage>
    );
  }

  return (
    <AppPage>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <AppPageHeader
          title="Chollos"
          description="Pisos baratos en toda España: comprar para alquilar o reformar y vender. Distinto del ranking de Oportunidades (descuento y score frente al mercado)."
          actions={
            <Link
              href={oportunidadesHrefFromFilters(filters)}
              className="rounded-xl border border-line bg-surface px-3 py-2 text-xs font-bold text-ink hover:border-lime/45"
            >
              Ir a Oportunidades →
            </Link>
          }
          meta={
            !loading ? (
              <span className="text-ink-muted">
                {zone?.label ?? "España"} · {totalQualified.toLocaleString("es-ES")} económicos en radar
              </span>
            ) : null
          }
        />

        <OpportunityFeedToolbar
          filters={filters}
          onChange={setFilters}
          sort={sort}
          onSortChange={setSort}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          locationQuery={locationQuery}
          onLocationQueryChange={setLocationQuery}
          onLocationPick={onLocationPick}
          activeCp={activeCp}
          onClearCp={() => {
            setActiveCp(null);
            setZone(null);
            setLocationQuery("");
          }}
          matchedCount={displayItems.length}
          catalogTotal={totalQualified}
          loading={loading}
          advancedOpen={advancedOpen}
          onAdvancedOpenChange={setAdvancedOpen}
          zoneLabel={zone?.label ?? null}
          matchedLabel="chollos"
          hideCatalogTotal={false}
          canExport={false}
          onReset={() => {
            setFilters(defaultChollosFilters());
            setSort("price_asc");
            setStrategy("any");
            setAdvancedOpen(false);
          }}
          zoneCpNote={
            zone
              ? `${zone.cp ? `CP ${zone.cp} · ` : ""}${Math.round(zone.radiusM / 1000)} km (solo baratos)`
              : "Búsqueda nacional"
          }
        />

        <CholloQuickChips
          filters={filters}
          onChange={setFilters}
          strategy={strategy}
          onStrategyChange={setStrategy}
        />

        {hiddenByPlan > 0 && (
          <div className="px-4 pb-3 lg:px-8">
            <PaywallCard
              compact
              title="Más chollos en planes de pago"
              description={`Vista previa: ${ent.showcaseLimit ?? 10} fichas. Hay ${hiddenByPlan.toLocaleString("es-ES")} más en el catálogo económico.`}
              primaryLabel="Ver planes"
              primaryHref="/app/premium"
            />
          </div>
        )}

        <AppPageBody wide>
          {loadError && (
            <p className="mb-4 rounded-xl border border-line bg-raised px-4 py-3 text-sm text-ink">{loadError}</p>
          )}

          {loading && (
            <>
              <InlineProgress messages={["Barriendo España por precio bajo…", "Priorizando €/m² y rentabilidad…"]} />
              <OpportunityFeedSkeleton count={16} />
            </>
          )}

          {!loading && displayItems.length === 0 && (
            <AppEmptyState
              title="Sin chollos con estos filtros"
              description="Amplía el precio máximo o cambia la provincia. También puedes probar la estrategia «Todo»."
              action={
                <AppPillButton
                  onClick={() => {
                    setFilters(defaultChollosFilters());
                    setStrategy("any");
                  }}
                >
                  Restablecer
                </AppPillButton>
              }
            />
          )}

          {!loading && viewMode === "map" && displayItems.length > 0 && (
            <div className="relative mb-6 h-[min(70vh,700px)] overflow-hidden rounded-2xl border border-line">
              <RoiScanMap
                pins={roiPins}
                selectedId={selected}
                onSelectPin={setSelected}
                className="absolute inset-0 h-full w-full"
                maxPins={160}
              />
            </div>
          )}

          {!loading && viewMode !== "map" && displayItems.length > 0 && (
            <div
              className={
                viewMode === "list"
                  ? "mx-auto flex max-w-4xl flex-col gap-3"
                  : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
              }
            >
              {displayItems.map((row) =>
                viewMode === "list" ? (
                  <RadarOpportunityListRow
                    key={row.id}
                    {...{
                      listingId: row.id,
                      title: decodeListingTitle(row.title ?? "Inmueble"),
                      city: row.city,
                      postalCode: row.postalCode,
                      price: row.price,
                      sqm: row.sqm,
                      roi: row.roi,
                      sourcePortal: row.sourcePortal,
                      thumbnailUrl: row.thumbnailUrl,
                      onSelect: () => setSelected(row.id),
                      selected: selected === row.id,
                    }}
                  />
                ) : (
                  <RadarOpportunityCard
                    key={row.id}
                    listingId={row.id}
                    title={decodeListingTitle(row.title ?? "Inmueble")}
                    city={row.city}
                    postalCode={row.postalCode}
                    price={row.price}
                    sourcePortal={row.sourcePortal}
                    thumbnailUrl={row.thumbnailUrl}
                    bedrooms={row.bedrooms}
                    bathrooms={row.bathrooms}
                    sqm={row.sqm}
                    roi={row.roi}
                    rentEst={row.rentEst}
                    sourceUrl={row.sourceUrl}
                    scrapedAt={row.scrapedAt}
                    summary={summaries[row.id] ?? null}
                    selected={selected === row.id}
                    onSelect={() => setSelected(row.id)}
                    returnTo={returnTo}
                    teaserLocked={"teaserLocked" in row ? Boolean(row.teaserLocked) : false}
                    scoreMode="chollos"
                    cholloScore={row.cholloScore ?? row.score ?? null}
                    feedDiscountPct={row.discountPct ?? null}
                  />
                )
              )}
            </div>
          )}

          {!loading && !zone && hasMoreFeed && viewMode !== "map" && (
            <div className="mt-6 flex justify-center pb-4">
              <AppPillButton
                disabled={loadingMore || !feedCursor}
                onClick={() => {
                  if (!feedCursor) return;
                  void loadFeed(activeCp, { cursor: feedCursor, append: true });
                }}
              >
                {loadingMore ? "Cargando…" : "Cargar más chollos"}
              </AppPillButton>
            </div>
          )}
        </AppPageBody>

        {selected && selectedListing && (
          <ListingQuickView
            listing={selectedListing}
            summary={summaries[selected] ?? null}
            summaryLoading={summariesLoading}
            onClose={() => setSelected(null)}
          />
        )}
      </div>
    </AppPage>
  );
}

export default function ChollosPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center p-8 text-sm text-ink-muted">Cargando chollos…</div>
      }
    >
      <ChollosPageContent />
    </Suspense>
  );
}