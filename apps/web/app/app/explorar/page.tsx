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
import { ExplorarMarketBar } from "@/components/explorar/ExplorarMarketBar";
import { ExplorarZoneInsights } from "@/components/explorar/ExplorarZoneInsights";
import { OpportunityFeedSkeleton } from "@/components/oportunidades/OpportunityFeedSkeleton";
import { AppEmptyState, AppPillButton } from "@/components/ui/AppPage";
import { InlineProgress } from "@/components/ui/AnalysisProgress";
import { computeExplorarZoneInsights } from "@/lib/explorar/zone-insights";
import { cpFromGeocodeLabel, type GeocodeHit } from "@/lib/map/geocode-spain";
import { radiusFromBbox } from "@/lib/map/cp-zone-stock";
import { applyListingViewPipeline } from "@/lib/listing/apply-opportunity-view";
import type { ScanRunFilters } from "@/lib/scan/bedroom-filter";
import { sanitizeExplorarFilters } from "@/lib/explorar/sanitize-explorar-filters";
import { defaultListingFilters } from "@/lib/scan/listing-filter-defaults";
import { mapListingFiltersToSearchParams } from "@/lib/map/map-listing-filters";
import Link from "next/link";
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

type InventoryView = "grid" | "list";
type MapFocus = "split" | "fullscreen";

function ExplorarPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [listings, setListings] = useState<ListingPin[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const lastBboxRef = useRef<[number, number, number, number] | null>(null);
  const [requestSent, setRequestSent] = useState(false);
  const [summaryMode, setSummaryMode] = useState<"whole" | "rooms">("whole");
  const [showIneLayer, setShowIneLayer] = useState(false);
  const [showRoiHeatmap, setShowRoiHeatmap] = useState(false);
  const [censusOverlay, setCensusOverlay] = useState<MapFeatureCollection | null>(null);
  const [roiHeatmapOverlay, setRoiHeatmapOverlay] = useState<MapFeatureCollection | null>(null);
  const lastZoomRef = useRef(12);
  const [cpQuery, setCpQuery] = useState("");
  const [cpLoading, setCpLoading] = useState(false);
  const [cpSummary, setCpSummary] = useState<string | null>(null);
  const [cpLoadError, setCpLoadError] = useState<string | null>(null);
  const [flyTo, setFlyTo] = useState<{ center: [number, number]; zoom: number } | null>(null);
  const [locationQuery, setLocationQuery] = useState("");
  const [filters, setFilters] = useState<ScanRunFilters>(() => defaultListingFilters());
  const [sort, setSort] = useState<ListingSort>("price_asc");
  const [inventoryView, setInventoryView] = useState<InventoryView>("grid");
  const [mapFocus, setMapFocus] = useState<MapFocus>("split");
  const [refineOpen, setRefineOpen] = useState(false);
  const [censusStatus, setCensusStatus] = useState<
    "off" | "zoom" | "loading" | "ok" | "empty" | "error"
  >("off");
  const [roiHeatmapStatus, setRoiHeatmapStatus] = useState<
    "off" | "zoom" | "loading" | "ok" | "empty" | "error" | "schema"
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
    if (vm === "map") setMapFocus("fullscreen");
    else if (vm === "list") setInventoryView("list");
    else if (vm === "grid") setInventoryView("grid");
    const listingInit = params.get("listing");
    if (listingInit) setSelected(listingInit);
    filtersUrlReady.current = true;
  }, []);

  useEffect(() => {
    if (!filtersUrlReady.current) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("cp")?.length === 5) return;
    setFlyTo({ center: [-3.7038, 40.4168], zoom: 11 });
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
    if (mapFocus === "fullscreen") fp.set("view", "map");
    else if (inventoryView !== "grid") fp.set("view", inventoryView);
    if (selected) fp.set("listing", selected);
    if (activeCp) fp.set("cp", activeCp);
    const qs = fp.toString();
    router.replace(qs ? `/app/explorar?${qs}` : "/app/explorar", { scroll: false });
  }, [filters, sort, inventoryView, mapFocus, activeCp, selected, router]);

  useEffect(() => {
    const lid = searchParams.get("listing");
    if (lid) setSelected(lid);
  }, [searchParams]);

  useEffect(() => {
    if (selected && !listings.some((l) => l.id === selected)) {
      setSelected(null);
    }
  }, [listings, selected]);

  const closeQuickView = useCallback(() => {
    setSelected(null);
  }, []);

  const selectListing = useCallback((id: string) => {
    setSelected(id);
  }, []);

  const explorarReturnTo = useMemo(
    () => (selected ? `/app/explorar?listing=${selected}` : "/app/explorar"),
    [selected]
  );

  const ROI_HEATMAP_MIN_ZOOM = 7;
  const ROI_HEATMAP_MAX_ZOOM = 12.5;

  const loadRoiHeatmap = useCallback(
    async (bbox: [number, number, number, number], zoom: number) => {
      if (!showRoiHeatmap) {
        setRoiHeatmapOverlay(null);
        setRoiHeatmapStatus("off");
        return;
      }
      if (zoom < ROI_HEATMAP_MIN_ZOOM || zoom > ROI_HEATMAP_MAX_ZOOM) {
        setRoiHeatmapOverlay(null);
        setRoiHeatmapStatus("zoom");
        return;
      }
      setRoiHeatmapStatus("loading");
      const [minLng, minLat, maxLng, maxLat] = bbox;
      const res = await fetch(
        `/api/map/roi-heatmap?minLng=${minLng}&minLat=${minLat}&maxLng=${maxLng}&maxLat=${maxLat}&zoom=${zoom}`
      );
      const data = (await res.json()) as MapFeatureCollection & { error?: string; code?: string };
      if (!res.ok) {
        setRoiHeatmapOverlay(null);
        setRoiHeatmapStatus(res.status === 503 ? "schema" : "error");
        return;
      }
      const n = data.features?.length ?? 0;
      setRoiHeatmapOverlay(n ? data : null);
      setRoiHeatmapStatus(n ? "ok" : "empty");
    },
    [showRoiHeatmap]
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
    setCpLoadError(null);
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
        if (seq === cpLoadSeq.current) {
          const msg = kickData.error ?? "No pudimos cargar este código postal. Prueba de nuevo en unos segundos.";
          setCpLoadError(msg);
          setCpSummary(msg);
        }
        return;
      }
      applyPayload(kickData);

      if (kickData.refreshStarted || kickData.stockSatisfied === false) {
        let lastTotal = kickData.totalInZone ?? kickData.total ?? 0;
        for (let i = 0; i < 28; i++) {
          if (seq !== cpLoadSeq.current) break;
          await new Promise((r) => setTimeout(r, 20_000));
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
        const msg =
          e instanceof Error
            ? e.message
            : "La búsqueda por CP tardó demasiado. Prueba otro código postal o vuelve en un momento.";
        setCpLoadError(msg);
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
      void loadRoiHeatmap(bbox, zoom);
    },
    [loadCensus, loadRoiHeatmap, filters]
  );

  useEffect(() => {
    const bbox = lastBboxRef.current;
    if (bbox) void loadMap(bbox, { zoom: lastZoomRef.current });
  }, [filters, loadMap]);

  useEffect(() => {
    const bbox = lastBboxRef.current;
    if (bbox) void loadCensus(bbox, lastZoomRef.current);
  }, [showIneLayer, loadCensus]);

  useEffect(() => {
    const bbox = lastBboxRef.current;
    if (bbox) void loadRoiHeatmap(bbox, lastZoomRef.current);
  }, [showRoiHeatmap, loadRoiHeatmap]);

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

  const zoneInsights = useMemo(
    () =>
      computeExplorarZoneInsights(
        listings.map((l) => ({
          price: l.price,
          sqm: l.sqm,
          source: l.source,
          roi: l.roi,
          isOpportunity: l.isOpportunity,
        }))
      ),
    [listings]
  );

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
      // Scan: sin ROI real (null) no se pinta punto en el mapa.
      displayListings.filter((l) => l.roi != null && l.roi > 0 && l.roi <= 50).map((l) => ({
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
    onSelectPin: selectListing,
    onBboxChange: loadMap,
    flyTo,
    initialView: SPAIN_VIEW,
    maxPins: 200 as const,
    censusOverlay,
    roiHeatmapOverlay,
    className: "absolute inset-0 h-full w-full",
  };

  const oportunidadesCpHref = activeCp
    ? oportunidadesHrefFromFilters(filters, { cp: activeCp })
    : null;

  const mapHeightClass =
    mapFocus === "fullscreen"
      ? "h-[min(78vh,780px)]"
      : "h-[min(44vh,520px)]";

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto bg-deep">
      <header className="border-b border-line/80 bg-gradient-to-b from-surface to-deep px-4 py-5 lg:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="eyebrow text-mint">Mapa · inventario local</p>
            <h1 className="text-2xl font-bold tracking-tight text-ink">Explorar mercado</h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Cuánto hay en venta en un CP o barrio: todos los portales, precios y mix — sin el ranking
              nacional de <strong className="font-semibold text-ink">Oportunidades</strong> ni el barrido
              ROI de <strong className="font-semibold text-ink">Scan</strong>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {oportunidadesCpHref && (
              <Link
                href={oportunidadesCpHref}
                className="rounded-xl border border-lime/35 bg-lime/10 px-3 py-2 text-xs font-bold text-lime hover:border-lime/60"
              >
                Chollos en Oportunidades
              </Link>
            )}
            <Link
              href="/app/scan/nuevo"
              className="rounded-xl border border-line bg-surface px-3 py-2 text-xs font-bold text-ink hover:border-ink/40"
            >
              Radar ROI
            </Link>
          </div>
        </div>
      </header>

      <ExplorarMarketBar
        locationQuery={locationQuery}
        onLocationQueryChange={onLocationQueryChange}
        onLocationPick={onLocationPick}
        activeCp={activeCp}
        onClearCp={clearZone}
        cpLoading={cpLoading}
        onRefreshZone={activeCp ? () => void loadByPostalCode(activeCp) : undefined}
        filters={filters}
        onChange={(next) => setFilters(sanitizeExplorarFilters(next))}
        sort={sort}
        onSortChange={setSort}
        inventoryView={inventoryView}
        onInventoryViewChange={setInventoryView}
        mapFocus={mapFocus}
        onMapFocusChange={setMapFocus}
        matchedCount={displayListings.length}
        refineOpen={refineOpen}
        onRefineOpenChange={setRefineOpen}
        showIneLayer={showIneLayer}
        onShowIneLayerChange={setShowIneLayer}
        showRoiHeatmap={showRoiHeatmap}
        onShowRoiHeatmapChange={setShowRoiHeatmap}
        roiHeatmapStatus={roiHeatmapStatus}
      />

      {showIneLayer && censusStatus !== "off" && (
        <p className="px-4 pb-1 text-[11px] text-ink-muted lg:px-8">
          {censusStatus === "zoom" && "Acerca el mapa (zoom 11+) para ver secciones INE."}
          {censusStatus === "empty" && "Sin secciones INE en esta vista (piloto Barcelona)."}
          {censusStatus === "error" && "Capa INE no disponible."}
          {censusStatus === "ok" && "Secciones INE visibles en el mapa."}
          {censusStatus === "loading" && "Cargando capa INE…"}
        </p>
      )}

      {showRoiHeatmap && roiHeatmapStatus !== "off" && (
        <p className="px-4 pb-1 text-[11px] text-ink-muted lg:px-8">
          {roiHeatmapStatus === "zoom" &&
            "Heatmap ROI: usa zoom 7–12 para ver mediana por CP (aleja un poco el mapa)."}
          {roiHeatmapStatus === "empty" && "Sin datos ROI agregados en esta vista."}
          {roiHeatmapStatus === "error" && "Heatmap ROI no disponible."}
          {roiHeatmapStatus === "schema" && "Heatmap ROI pendiente de migración en Supabase."}
          {roiHeatmapStatus === "ok" && "Verde = mayor ROI bruto mediano por CP · rojo = menor."}
          {roiHeatmapStatus === "loading" && "Calculando heatmap por CP…"}
        </p>
      )}

      <div className="px-4 pt-4 lg:px-8">
        <div
          className={`relative overflow-hidden rounded-2xl border border-line bg-surface shadow-sm ${mapHeightClass}`}
        >
          <RoiScanMap {...mapProps} />
          {!cpLoading && listings.length === 0 && (
            <div className="pointer-events-none absolute inset-x-4 bottom-4 rounded-xl border border-line/80 bg-deep/90 p-4 text-center text-sm text-ink-muted backdrop-blur-sm">
              {cpLoadError ? (
                <>
                  <p className="font-medium text-[var(--c-danger,#f87171)]">Error al cargar la zona</p>
                  <p className="mt-1 text-xs text-ink-muted">{cpLoadError}</p>
                </>
              ) : (
                <>
                  <p className="font-medium text-ink">Mueve el mapa o busca un CP</p>
                  <p className="mt-1 text-xs">
                    Zoom {Math.ceil(EXPLORAR_MIN_ZOOM_FOR_BBOX)}+ en una ciudad o escribe un código postal arriba.
                  </p>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {cpLoading && listings.length === 0 && (
        <div className="px-4 pt-4 lg:px-8">
          <InlineProgress
            messages={["Importando anuncios de portales…", "Construyendo el mapa de la zona…"]}
          />
          <OpportunityFeedSkeleton count={8} />
        </div>
      )}

      {listings.length > 0 && (
        <>
          <ExplorarZoneInsights
            insights={zoneInsights}
            activeCp={activeCp}
            oportunidadesHref={oportunidadesCpHref}
            zoneLabel={locationQuery || cpSummary}
          />

          {filtersHidingAll && (
            <p className="mx-4 mt-4 rounded-xl border border-lime/35 bg-lime/10 px-4 py-3 text-sm text-ink lg:mx-8">
              Los filtros ocultan todo el inventario. Mostramos{" "}
              <strong>{displayListings.length}</strong> con criterios de mercado relajados.
            </p>
          )}

          {displayListings.length === 0 && !filtersHidingAll && (
            <div className="px-4 pt-4 lg:px-8">
              <AppEmptyState
                title="Ningún anuncio con estos filtros"
                description="Amplía precio, m² o portales en la barra de mercado."
                action={
                  <AppPillButton
                    onClick={() => {
                      setFilters(sanitizeExplorarFilters(defaultListingFilters()));
                      setSort("price_asc");
                      setRefineOpen(false);
                    }}
                  >
                    Quitar filtros
                  </AppPillButton>
                }
              />
            </div>
          )}

          {mapFocus === "split" && displayListings.length > 0 && (
            <section className="px-4 pb-12 pt-6 lg:px-8">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                <h2 className="text-lg font-semibold text-ink">Inventario en el mapa</h2>
                <p className="text-xs text-ink-muted">
                  Fichas sin score de oportunidad — para investir con criterio, pasa a Oportunidades.
                </p>
              </div>
              <div
                className={
                  inventoryView === "grid"
                    ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                    : "mx-auto flex max-w-4xl flex-col gap-3"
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
                    onSelect={() => selectListing(l.id)}
                    compact
                    summary={summaries[l.id] ?? null}
                    summaryLoading={summariesLoading}
                    returnTo={explorarReturnTo}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {!cpLoading && listings.length === 0 && (
        <div className="px-4 py-6 lg:px-8">
          <AppPillButton disabled={requestSent} onClick={() => void requestCoverage()}>
            {requestSent ? "Solicitud enviada" : "Solicitar cobertura en esta vista del mapa"}
          </AppPillButton>
        </div>
      )}

      {selected && selectedListing && (
        <ListingQuickView
          listing={selectedListing}
          summary={summaries[selected] ?? null}
          summaryLoading={summariesLoading}
          onClose={closeQuickView}
        />
      )}
    </div>
  );
}

export default function ExplorarPage() {
  return (
    <Suspense fallback={<div className="flex h-full items-center justify-center p-8 text-sm text-ink-muted">Cargando explorar…</div>}>
      <ExplorarPageContent />
    </Suspense>
  );
}
