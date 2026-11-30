"use client";

import { ListingQuickView } from "@/components/listings/ListingQuickView";
import type { SidePanelListing } from "@/components/listings/ListingDetailSidePanel";
import { PremiumListingCard } from "@/components/listings/PremiumListingCard";
import { pinFallbackListing } from "@/lib/listing/resolve-side-panel-listing";
import { useListingSummaries } from "@/lib/listing/use-listing-summaries";
import { RoiScanMap } from "@/components/map/RoiScanMapLazy";
import type { MapFeatureCollection } from "@/lib/map/geojson-types";
import { EXPLORAR_MIN_ZOOM_FOR_BBOX, ZONE_STOCK_TARGET } from "@/lib/map/cp-zone-stock";
import { SPAIN_VIEW } from "@/lib/map/spain-bounds";
import { decodeListingTitle } from "@/lib/decode-html";
import type { ListingSort } from "@/components/filters/ListingFiltersPanel";
import { OpportunityFeedSkeleton } from "@/components/oportunidades/OpportunityFeedSkeleton";
import { OpportunityFeedToolbar } from "@/components/oportunidades/OpportunityFeedToolbar";
import { OpportunityQuickChips } from "@/components/oportunidades/OpportunityQuickChips";
import { AppEmptyState, AppPage, AppPageBody, AppPageHeader, AppPillButton } from "@/components/ui/AppPage";
import { InlineProgress } from "@/components/ui/AnalysisProgress";
import { cpFromGeocodeLabel, type GeocodeHit } from "@/lib/map/geocode-spain";
import { radiusFromBbox } from "@/lib/map/cp-zone-stock";
import { applyListingViewPipeline } from "@/lib/listing/apply-opportunity-view";
import type { ScanRunFilters } from "@/lib/scan/bedroom-filter";
import { sanitizeExplorarFilters } from "@/lib/explorar/sanitize-explorar-filters";
import { defaultListingFilters } from "@/lib/scan/listing-filter-defaults";
import { mapListingFiltersToSearchParams } from "@/lib/map/map-listing-filters";
import Link from "next/link";
import { portalBadge } from "@/lib/portals";
import {
  filtersToUrlSearchParams,
  mergeUrlFiltersInto,
  oportunidadesHrefFromFilters,
} from "@/lib/filters/url-sync";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";

const FILTERS_STORAGE_KEY = "pi-explorar-filters-v1";

type ListingPin = {
  id: string;
  lng: number;
  lat: number;
  roi: number | null;
  price: number;
  source: string | null;
  title: string | null;
  sourceUrl: string | null;
  city?: string | null;
  thumbnailUrl?: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  sqm?: number | null;
  rentEst?: number | null;
  rentConfidence?: string | null;
  geocodeQuality?: number | null;
  scrapedAt?: string | null;
  isOpportunity?: boolean;
  opportunityScore?: number | null;
  discountPct?: number | null;
};

type ExplorarViewMode = "list" | "grid" | "map";

function ExplorarPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [listings, setListings] = useState<ListingPin[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const lastBboxRef = useRef<[number, number, number, number] | null>(null);
  const [requestSent, setRequestSent] = useState(false);
  const [summaryMode, setSummaryMode] = useState<"whole" | "rooms">("whole");
  const [showIneLayer, setShowIneLayer] = useState(false);
  const [censusOverlay, setCensusOverlay] = useState<MapFeatureCollection | null>(null);
  const lastZoomRef = useRef(12);
  const [cpQuery, setCpQuery] = useState("");
  const [cpLoading, setCpLoading] = useState(false);
  const [cpSummary, setCpSummary] = useState<string | null>(null);
  const [flyTo, setFlyTo] = useState<{ center: [number, number]; zoom: number } | null>(null);
  const [locationQuery, setLocationQuery] = useState("");
  const [filters, setFilters] = useState<ScanRunFilters>(() => defaultListingFilters());
  const [sort, setSort] = useState<ListingSort>("score_desc");
  const [viewMode, setViewMode] = useState<ExplorarViewMode>("grid");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [censusStatus, setCensusStatus] = useState<
    "off" | "zoom" | "loading" | "ok" | "empty" | "error"
  >("off");
  const cpLoadSeq = useRef(0);
  const mapLoadSeq = useRef(0);
  const filtersUrlReady = useRef(false);
  const [activeCp, setActiveCp] = useState<string | null>(null);
  const activeCpRef = useRef<string | null>(null);

  useEffect(() => {
    let base = defaultListingFilters();
    try {
      const raw = sessionStorage.getItem(FILTERS_STORAGE_KEY);
      if (raw) base = { ...base, ...JSON.parse(raw) };
    } catch {
      /* ignore */
    }
    const params = new URLSearchParams(window.location.search);
    setFilters(sanitizeExplorarFilters(mergeUrlFiltersInto(base, params) as ScanRunFilters));
    const sortParam = params.get("sort");
    if (
      sortParam === "price_asc" ||
      sortParam === "price_desc" ||
      sortParam === "sqm_desc" ||
      sortParam === "roi_desc" ||
      sortParam === "score_desc" ||
      sortParam === "discount_desc"
    ) {
      setSort(sortParam);
    }
    const vm = params.get("view");
    if (vm === "list" || vm === "grid" || vm === "map") setViewMode(vm);
    filtersUrlReady.current = true;
  }, []);

  useEffect(() => {
    if (!filtersUrlReady.current) return;
    try {
      sessionStorage.setItem(FILTERS_STORAGE_KEY, JSON.stringify(filters));
    } catch {
      /* ignore */
    }
    const fp = filtersToUrlSearchParams(filters);
    fp.set("sort", sort);
    if (viewMode !== "grid") fp.set("view", viewMode);
    const listing = searchParams.get("listing");
    if (listing) fp.set("listing", listing);
    if (activeCp) fp.set("cp", activeCp);
    const qs = fp.toString();
    router.replace(qs ? `/app/explorar?${qs}` : "/app/explorar", { scroll: false });
  }, [filters, sort, viewMode, activeCp, router, searchParams]);

  useEffect(() => {
    const lid = searchParams.get("listing");
    if (lid) setSelected(lid);
  }, [searchParams]);

  const explorarReturnTo = useMemo(
    () => (selected ? `/app/explorar?listing=${selected}` : "/app/explorar"),
    [selected]
  );

  const loadCensus = useCallback(
    async (bbox: [number, number, number, number], zoom: number) => {
      if (!showIneLayer) {
        setCensusOverlay(null);
        setCensusStatus("off");
        return;
      }
      if (zoom < 11) {
        setCensusOverlay(null);
        setCensusStatus("zoom");
        return;
      }
      setCensusStatus("loading");
      const [minLng, minLat, maxLng, maxLat] = bbox;
      const res = await fetch(
        `/api/map/census-sections?minLng=${minLng}&minLat=${minLat}&maxLng=${maxLng}&maxLat=${maxLat}&zoom=${zoom}`
      );
      if (!res.ok) {
        setCensusOverlay(null);
        setCensusStatus("error");
        return;
      }
      const data = (await res.json()) as MapFeatureCollection & { error?: string };
      if (data.error) {
        setCensusOverlay(null);
        setCensusStatus("error");
        return;
      }
      const n = data.features?.length ?? 0;
      setCensusOverlay(n ? data : null);
      setCensusStatus(n ? "ok" : "empty");
    },
    [showIneLayer]
  );

  const loadByPostalCode = useCallback(async (cpOverride?: string) => {
    const cp = (cpOverride ?? cpQuery).replace(/\D/g, "").slice(0, 5);
    if (cp.length !== 5) return;
    const seq = ++cpLoadSeq.current;
    setActiveCp(cp);
    activeCpRef.current = cp;
    setCpLoading(true);
    setCpSummary(null);
    try {
      const applyPayload = (data: {
        features?: ListingPin[];
        total?: number;
        totalInZone?: number;
        byPortal?: Record<string, number>;
        center?: { lat: number; lng: number };
        stockSatisfied?: boolean;
      }) => {
        if (seq !== cpLoadSeq.current) return;
        const feats = data.features ?? [];
        setListings(feats);
        if (data.center) {
          setFlyTo({ center: [data.center.lng, data.center.lat], zoom: 14 });
        }
        const parts = data.byPortal
          ? Object.entries(data.byPortal)
              .sort((a, b) => b[1] - a[1])
              .map(([p, n]) => `${p} ${n}`)
              .join(" · ")
          : "";
        const n = data.totalInZone ?? data.total ?? feats.length;
        const stockNote =
          data.stockSatisfied === false
            ? ` · objetivo ${ZONE_STOCK_TARGET} (importando…)`
            : " · zona lista";
        setCpSummary(
          `${n} ventas CP ${cp}${stockNote}${parts ? ` · ${parts}` : ""}`
        );
      };

      setCpSummary("Importando portales en segundo plano…");
      const kick = await fetch(`/api/map/listings-by-cp?cp=${cp}&max=800&live=1&wait=0`);
      const kickData = (await kick.json()) as {
        features?: ListingPin[];
        total?: number;
        byPortal?: Record<string, number>;
        center?: { lat: number; lng: number };
        error?: string;
        refreshStarted?: boolean;
        totalInZone?: number;
        stockSatisfied?: boolean;
      };
      if (!kick.ok) {
        if (seq === cpLoadSeq.current) setCpSummary(kickData.error ?? "Error al cargar CP");
        return;
      }
      applyPayload(kickData);

      if (kickData.refreshStarted || kickData.stockSatisfied === false) {
        let lastTotal = kickData.totalInZone ?? kickData.total ?? 0;
        for (let i = 0; i < 28; i++) {
          if (seq !== cpLoadSeq.current) break;
          await new Promise((r) => setTimeout(r, 10_000));
          setCpSummary(`Importando portales… (${(i + 1) * 10}s) · ${lastTotal}/${ZONE_STOCK_TARGET}`);
          const poll = await fetch(`/api/map/listings-by-cp?cp=${cp}&max=800&live=0`);
          const pollData = (await poll.json()) as typeof kickData;
          if (!poll.ok) continue;
          applyPayload(pollData);
          const t = pollData.totalInZone ?? pollData.total ?? 0;
          if (t > lastTotal) lastTotal = t;
          if (pollData.stockSatisfied || t >= ZONE_STOCK_TARGET) break;
        }
      }
    } catch (e) {
      if (seq === cpLoadSeq.current) {
        const msg = e instanceof Error ? e.message : "Error";
        setCpSummary(msg);
      }
    } finally {
      if (seq === cpLoadSeq.current) setCpLoading(false);
    }
  }, [cpQuery]);

  useEffect(() => {
    const cp = searchParams.get("cp")?.replace(/\D/g, "").slice(0, 5);
    if (cp?.length === 5 && cp !== activeCpRef.current) {
      setCpQuery(cp);
      void loadByPostalCode(cp);
    }
  }, [searchParams, loadByPostalCode]);

  /**
   * Barrio o municipio: mismo feed de zona que Oportunidades, pero como pins del mapa.
   * Antes solo se volaba y no se cargaba inventario del área.
   */
  const loadByArea = useCallback(
    async (hit: GeocodeHit, cp: string | null) => {
      const seq = ++cpLoadSeq.current;
      activeCpRef.current = null;
      setActiveCp(null);
      setCpLoading(true);
      setCpSummary("Cargando zona…");
      const radiusM = radiusFromBbox(hit.bbox, 6500);
      try {
        const body = {
          lat: hit.lat,
          lng: hit.lng,
          cp: cp ?? undefined,
          cpBbox: hit.bbox,
          radiusM,
          limit: 400,
          live: true,
          chollosOnly: false,
          maxAgeDays: 0,
          label: hit.label,
        };
        const r = await fetch("/api/opportunities/zone", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = (await r.json()) as {
          items?: {
            id: string;
            lat: number | null;
            lng: number | null;
            price: number;
            roi: number | null;
            title: string | null;
            city?: string | null;
            sourcePortal?: string | null;
            sourceUrl?: string | null;
            thumbnailUrl?: string | null;
            bedrooms?: number | null;
            bathrooms?: number | null;
            sqm?: number | null;
            rentEst?: number | null;
            rentConfidence?: string | null;
            scrapedAt?: string | null;
            isOpportunity?: boolean;
          }[];
          totalInZone?: number;
          opportunitiesInZone?: number;
          radiusM?: number;
          error?: string;
        };
        if (seq !== cpLoadSeq.current) return;
        if (!r.ok) {
          setCpSummary(data.error ?? "No se pudo cargar la zona");
          return;
        }
        const features: ListingPin[] = (data.items ?? [])
          .filter((it) => it.lat != null && it.lng != null)
          .map((it) => ({
            id: it.id,
            lng: it.lng as number,
            lat: it.lat as number,
            price: it.price,
            roi: it.roi,
            source: it.sourcePortal ?? null,
            title: it.title ?? null,
            city: it.city ?? null,
            sourceUrl: it.sourceUrl ?? null,
            thumbnailUrl: it.thumbnailUrl ?? null,
            bedrooms: it.bedrooms,
            bathrooms: it.bathrooms,
            sqm: it.sqm,
            rentEst: it.rentEst,
            rentConfidence: it.rentConfidence,
            scrapedAt: it.scrapedAt,
            isOpportunity: it.isOpportunity,
          }));
        setListings(features);
        const km = Math.round((data.radiusM ?? radiusM) / 1000);
        setCpSummary(
          `${data.totalInZone ?? features.length} anuncios · ${km} km a la redonda · ${
            data.opportunitiesInZone ?? 0
          } oportunidades`
        );
        setFlyTo({ center: [hit.lng, hit.lat], zoom: hit.bbox ? 13 : 14 });
      } catch {
        if (seq === cpLoadSeq.current) setCpSummary("Error de red al cargar la zona");
      } finally {
        if (seq === cpLoadSeq.current) setCpLoading(false);
      }
    },
    []
  );

  const onLocationPick = useCallback(
    (hit: GeocodeHit) => {
      const cp = cpFromGeocodeLabel(hit.label);
      setLocationQuery(hit.label);
      if (cp) {
        setCpQuery(cp);
        void loadByPostalCode(cp);
        return;
      }
      setCpQuery("");
      activeCpRef.current = null;
      setActiveCp(null);
      void loadByArea(hit, null);
    },
    [loadByPostalCode, loadByArea]
  );

  /** El buscador es controlado: al escribir se limpia el resultado anterior. */
  const onLocationQueryChange = useCallback((q: string) => {
    setLocationQuery(q);
  }, []);

  const loadMap = useCallback(
    async (bbox: [number, number, number, number], meta?: { zoom: number }) => {
      lastBboxRef.current = bbox;
      const zoom = meta?.zoom ?? lastZoomRef.current;
      if (meta?.zoom != null) lastZoomRef.current = meta.zoom;
      const seq = ++mapLoadSeq.current;
      if (!activeCpRef.current && zoom < EXPLORAR_MIN_ZOOM_FOR_BBOX) {
        if (seq === mapLoadSeq.current) setListings([]);
        return;
      }
      const [minLng, minLat, maxLng, maxLat] = bbox;
      const zoomQ = meta?.zoom != null ? `&zoom=${meta.zoom}` : "";
      const cpQ = activeCpRef.current ? `&cp=${activeCpRef.current}` : "";
      const filterQ = mapListingFiltersToSearchParams(filters);
      const res = await fetch(
        `/api/map/listings?minLng=${minLng}&minLat=${minLat}&maxLng=${maxLng}&maxLat=${maxLat}${zoomQ}${cpQ}${filterQ}`
      );
      if (seq !== mapLoadSeq.current) return;
      if (res.ok) {
        const data = (await res.json()) as { features: ListingPin[] };
        setListings(data.features ?? []);
      }
      void loadCensus(bbox, zoom);
    },
    [loadCensus, filters]
  );

  useEffect(() => {
    const bbox = lastBboxRef.current;
    if (bbox) void loadMap(bbox, { zoom: lastZoomRef.current });
  }, [filters, loadMap]);

  useEffect(() => {
    const bbox = lastBboxRef.current;
    if (bbox) void loadCensus(bbox, lastZoomRef.current);
  }, [showIneLayer, loadCensus]);

  const listingIds = useMemo(() => {
    const ids = listings.slice(0, 55).map((l) => l.id);
    if (selected && !ids.includes(selected)) ids.push(selected);
    return ids;
  }, [listings, selected]);
  const { summaries, loading: summariesLoading } = useListingSummaries(listingIds, {
    mode: summaryMode,
    detailId: selected,
  });

  const relaxedFilters = useMemo(
    (): ScanRunFilters => sanitizeExplorarFilters(filters),
    [filters]
  );

  const filteredListings = useMemo(
    () =>
      applyListingViewPipeline(
        listings.map((l) => ({
          ...l,
          source_portal: l.source,
          sourceUrl: l.sourceUrl ?? undefined,
          roi: l.roi,
          rentConfidence: l.rentConfidence,
          scrapedAt: l.scrapedAt,
          opportunityScore: l.opportunityScore,
        })),
        filters,
        sort,
        summaries
      ),
    [listings, filters, sort, summaries]
  );

  const filteredRelaxed = useMemo(() => {
    if (filteredListings.length > 0) return filteredListings;
    return applyListingViewPipeline(
      listings.map((l) => ({
        ...l,
        source_portal: l.source,
        sourceUrl: l.sourceUrl ?? undefined,
        roi: l.roi,
        rentConfidence: l.rentConfidence,
        scrapedAt: l.scrapedAt,
        opportunityScore: l.opportunityScore,
      })),
      relaxedFilters,
      sort,
      summaries
    );
  }, [filteredListings, listings, relaxedFilters, sort, summaries]);

  const filtersHidingAll = filteredListings.length === 0 && filteredRelaxed.length > 0;
  const displayListings = filtersHidingAll ? filteredRelaxed : filteredListings;

  const portalSummary = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const l of displayListings) {
      const key = l.source ?? "unknown";
      counts[key] = (counts[key] ?? 0) + 1;
    }
    const parts = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([key, n]) => `${portalBadge(key).name} ${n}`);
    return parts.length > 0 ? parts.join(" · ") : null;
  }, [displayListings]);

  async function requestCoverage() {
    const bbox = lastBboxRef.current;
    if (!bbox) return;
    const [minLng, minLat, maxLng, maxLat] = bbox;
    const res = await fetch("/api/map/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ minLng, minLat, maxLng, maxLat, note: "Explorar sin pins" }),
    });
    if (res.ok) setRequestSent(true);
  }

  const roiPins = useMemo(
    () =>
      displayListings.map((l) => ({
        id: l.id,
        lng: l.lng,
        lat: l.lat,
        roi: l.roi,
        price: l.price,
        rentEst: l.rentEst ?? null,
        rentConfidence: l.rentConfidence ?? null,
        geocodeQuality: l.geocodeQuality ?? null,
      })),
    [displayListings]
  );

  const selectedListing = useMemo((): SidePanelListing | null => {
    if (!selected) return null;
    const l = displayListings.find((x) => x.id === selected) ?? listings.find((x) => x.id === selected);
    if (l) {
      return {
        id: l.id,
        title: l.title,
        price: l.price,
        city: l.city,
        sourcePortal: l.source,
        thumbnailUrl: l.thumbnailUrl,
        bedrooms: l.bedrooms,
        bathrooms: l.bathrooms,
        sqm: l.sqm,
        roi: l.roi,
        rentEst: l.rentEst ?? null,
        sourceUrl: l.sourceUrl,
      };
    }
    const pin = roiPins.find((p) => p.id === selected);
    if (pin) return pinFallbackListing(selected, pin);
    return null;
  }, [selected, displayListings, listings, roiPins]);

  const clearZone = useCallback(() => {
    setActiveCp(null);
    activeCpRef.current = null;
    setCpQuery("");
    setLocationQuery("");
    setListings([]);
    setCpSummary(null);
    setFlyTo(null);
  }, []);

  const mapProps = {
    pins: roiPins,
    selectedId: selected,
    onSelectPin: setSelected,
    onBboxChange: loadMap,
    flyTo,
    initialView: SPAIN_VIEW,
    maxPins: 200 as const,
    censusOverlay,
    className: "absolute inset-0 h-full w-full",
  };

  return (
    <AppPage>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <AppPageHeader
          title="Explorar mercado"
          description="Busca un CP o zona; el mapa carga ventas en vivo. Sin catálogo nacional — solo el área que eliges."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {activeCp && (
                <Link
                  href={oportunidadesHrefFromFilters(filters, { cp: activeCp })}
                  className="rounded-xl border border-lime/35 bg-lime/10 px-3 py-2 text-xs font-bold text-lime hover:border-lime/60"
                >
                  Oportunidades · CP {activeCp}
                </Link>
              )}
              <Link
                href="/app/scan/nuevo"
                className="rounded-xl bg-raised px-3 py-2 text-xs font-bold text-white"
              >
                Nuevo scan ROI
              </Link>
            </div>
          }
          meta={
            listings.length > 0 ? (
              <>
                <span className="font-semibold tabular-nums text-ink">
                  {displayListings.length.toLocaleString("es-ES")}
                </span>
                {displayListings.length !== listings.length && (
                  <span className="text-ink-muted">
                    {" "}
                    de {listings.length.toLocaleString("es-ES")}
                  </span>
                )}{" "}
                ventas en zona
                {portalSummary ? (
                  <span className="hidden text-ink-muted sm:inline"> · {portalSummary}</span>
                ) : null}
              </>
            ) : cpSummary ? (
              <span className="text-ink-muted">{cpSummary}</span>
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
          onLocationQueryChange={onLocationQueryChange}
          onLocationPick={onLocationPick}
          activeCp={activeCp}
          onClearCp={clearZone}
          matchedCount={displayListings.length}
          catalogTotal={listings.length}
          zoneImporting={cpLoading}
          loading={cpLoading && listings.length === 0}
          onRefreshZone={
            activeCp ? () => void loadByPostalCode(activeCp) : undefined
          }
          advancedOpen={advancedOpen}
          onAdvancedOpenChange={setAdvancedOpen}
          hideExplorarLink
          matchedLabel="ventas"
          zoneCpNote={
            activeCp
              ? `CP ${activeCp} · scrape en vivo`
              : cpSummary && !activeCp
                ? cpSummary
                : null
          }
          onReset={() => {
            setFilters(sanitizeExplorarFilters(defaultListingFilters()));
            setSort("score_desc");
            setAdvancedOpen(false);
          }}
        />
        <OpportunityQuickChips filters={filters} onChange={setFilters} />

        <div className="flex flex-wrap items-center gap-3 border-b border-line/60 px-4 py-2 text-[11px] text-ink-muted lg:px-8">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={showIneLayer}
              onChange={(e) => setShowIneLayer(e.target.checked)}
              className="accent-violet-700"
            />
            Capa INE (piloto Barcelona, zoom ≥ 11)
          </label>
          {showIneLayer && censusStatus === "zoom" && <span>Acerca el mapa para ver secciones.</span>}
          {showIneLayer && censusStatus === "empty" && (
            <span className="text-lime">Sin secciones INE en esta vista.</span>
          )}
          {showIneLayer && censusStatus === "error" && (
            <span className="text-ink">Capa INE no disponible.</span>
          )}
          {showIneLayer && censusStatus === "ok" && (
            <span className="text-mint">Secciones INE visibles.</span>
          )}
        </div>

        <AppPageBody wide>
          {cpLoading && listings.length === 0 && (
            <>
              <InlineProgress
                messages={[
                  "Importando anuncios de portales…",
                  "Sincronizando inventario de la zona…",
                ]}
              />
              <OpportunityFeedSkeleton count={16} />
            </>
          )}

          {!cpLoading && listings.length === 0 && (
            <AppEmptyState
              title="Empieza por una zona"
              description={`Busca un CP de 5 dígitos o un municipio arriba. También puedes abrir Mapa y acercar hasta zoom ${Math.ceil(EXPLORAR_MIN_ZOOM_FOR_BBOX)}+.`}
              action={
                <AppPillButton
                  disabled={requestSent}
                  onClick={() => void requestCoverage()}
                >
                  {requestSent ? "Solicitud enviada" : "Solicitar cobertura en el mapa"}
                </AppPillButton>
              }
            />
          )}

          {filtersHidingAll && (
            <p className="mb-4 rounded-xl border border-lime/35 bg-lime/10 px-4 py-3 text-sm text-ink">
              Los filtros ocultan todos los anuncios. Mostramos{" "}
              <strong>{displayListings.length}</strong> con criterios relajados (sin descuento ni antigüedad).
            </p>
          )}

          {listings.length > 0 && displayListings.length === 0 && !filtersHidingAll && (
            <AppEmptyState
              title="Ningún anuncio con estos filtros"
              description={`Hay ${listings.length} ventas en la zona. Relaja precio, ROI o portales.`}
              action={
                <AppPillButton
                  onClick={() => {
                    setFilters(sanitizeExplorarFilters(defaultListingFilters()));
                    setSort("score_desc");
                    setAdvancedOpen(false);
                  }}
                >
                  Quitar filtros estrictos
                </AppPillButton>
              }
            />
          )}

          {viewMode === "map" && listings.length > 0 && (
            <div className="relative mb-6 h-[min(78vh,760px)] overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
              <RoiScanMap {...mapProps} />
            </div>
          )}

          {viewMode !== "map" && displayListings.length > 0 && (
            <div className="flex min-h-0 flex-col gap-6 xl:flex-row xl:items-start">
              <div
                className={
                  viewMode === "grid"
                    ? "grid min-w-0 flex-1 gap-5 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-2 2xl:grid-cols-3"
                    : "mx-auto flex w-full max-w-4xl flex-1 flex-col gap-3"
                }
              >
                {displayListings.map((l) => (
                  <PremiumListingCard
                    key={l.id}
                    listingId={l.id}
                    title={decodeListingTitle(l.title ?? "Inmueble")}
                    city={l.city}
                    price={l.price}
                    sourcePortal={l.source}
                    thumbnailUrl={l.thumbnailUrl}
                    bedrooms={l.bedrooms}
                    bathrooms={l.bathrooms}
                    sqm={l.sqm}
                    roi={l.roi}
                    rentEst={l.rentEst}
                    sourceUrl={l.sourceUrl ?? undefined}
                    scrapedAt={l.scrapedAt}
                    markedOpportunity={l.isOpportunity === true}
                    selected={selected === l.id}
                    onHover={() => setSelected(l.id)}
                    onSelect={() => setSelected(l.id)}
                    compact
                    summary={summaries[l.id] ?? null}
                    summaryLoading={summariesLoading}
                    returnTo={explorarReturnTo}
                  />
                ))}
              </div>
              <div className="sticky top-4 hidden h-[min(80vh,720px)] w-full shrink-0 overflow-hidden rounded-2xl border border-line bg-surface shadow-sm xl:block xl:w-[min(42%,480px)]">
                <RoiScanMap {...mapProps} />
              </div>
            </div>
          )}
        </AppPageBody>
      </div>

      {selected && selectedListing && (
        <ListingQuickView
          listing={selectedListing}
          summary={summaries[selected] ?? null}
          summaryLoading={summariesLoading}
          onClose={() => setSelected(null)}
        />
      )}
    </AppPage>
  );
}

export default function ExplorarPage() {
  return (
    <Suspense fallback={<div className="flex h-full items-center justify-center p-8 text-sm text-ink-muted">Cargando explorar…</div>}>
      <ExplorarPageContent />
    </Suspense>
  );
}
