"use client";

import type { ScanPolygon } from "@/lib/scan/types";
import { MapViewControls } from "@/components/map/MapViewControls";
import { polygonBounds } from "@/lib/map/polygon-bounds";
import { BARCELONA_VIEW, SPAIN_BBOX, SPAIN_MAX_BOUNDS, SPAIN_VIEW, type SpainMapView } from "@/lib/map/spain-bounds";
import type { MapFeatureCollection } from "@/lib/map/geojson-types";
import { layoutMapPins } from "@/lib/map/layout-map-pins";
import { applyOscuroContrast } from "@/lib/map/apply-oscuro-contrast";
import { mapStyleFor, type MapTheme, type MapVisualMode } from "@/lib/map/map-styles";
import maplibregl from "maplibre-gl";
import { useEffect, useMemo, useRef, useState } from "react";

export type RoiPin = {
  id: string;
  lng: number;
  lat: number;
  roi: number | null;
  price: number;
  rentEst?: number | null;
  rentConfidence?: string | null;
  geocodeQuality?: number | null;
};

type Props = {
  pins?: RoiPin[];
  drawMode?: boolean;
  /** Un clic en el mapa fija el centro (scan por radio). */
  pickCenterMode?: boolean;
  onMapCenterPick?: (lng: number, lat: number) => void;
  polygon?: ScanPolygon | null;
  onPolygonChange?: (polygon: ScanPolygon | null) => void;
  onBboxChange?: (bbox: [number, number, number, number], meta?: { zoom: number }) => void;
  selectedId?: string | null;
  onSelectPin?: (id: string) => void;
  className?: string;
  /** Centra el mapa (p. ej. tras geocodificar en España). */
  flyTo?: { center: [number, number]; zoom: number } | null;
  showViewControls?: boolean;
  maxPins?: number;
  /** Estilo visual del área de búsqueda (círculo azul vs polígono dibujado). */
  zoneVisual?: "radius" | "drawn";
  centerMarker?: { lng: number; lat: number } | null;
  /** Vista al crear el mapa (explorar = España; scan = Barcelona por defecto). */
  initialView?: SpainMapView;
  /** Encuadra el mapa cuando cambia el polígono de scan (resultados / geocodificar). */
  autoFitPolygon?: boolean;
  /** Si se define, solo re-encuadra cuando cambia esta clave (p. ej. centro), no cada vértice del círculo. */
  polygonFitKey?: string | null;
  /** Encuadra según pins (p. ej. resultados del scan) si no hay polígono. */
  autoFitPins?: boolean;
  /** Encuadre explícito (prioridad sobre autoFit*). Cambia fitKey al cambiar scan/zona. */
  mapFitBounds?: [[number, number], [number, number]] | null;
  fitKey?: string;
  /** Capa INE (secciones censales) — GeoJSON FeatureCollection. */
  censusOverlay?: MapFeatureCollection | null;
  /** Mediana ROI por CP (puntos / círculos en mapa). */
  roiHeatmapOverlay?: MapFeatureCollection | null;
  /** Tema inicial del mapa (scan/oportunidades: oscuro por defecto). */
  initialTheme?: MapTheme;
};

function isInSpain(lng: number, lat: number) {
  return (
    lng >= SPAIN_BBOX.minLng &&
    lng <= SPAIN_BBOX.maxLng &&
    lat >= SPAIN_BBOX.minLat &&
    lat <= SPAIN_BBOX.maxLat
  );
}

const POLY_SOURCE = "scan-polygon";
const CENSUS_SOURCE = "census-sections";
const ROI_HEATMAP_SOURCE = "roi-heatmap";
const RADAR_SOURCE = "radar-zone";
const RADAR_SWEEP_SOURCE = "radar-sweep";
const RADAR_LIME = "#e0fcb9";
const RADAR_INK = "#0f172a";

function radarPalette(theme: MapTheme) {
  return theme === "claro"
    ? {
        stroke: RADAR_INK,
        fill: RADAR_INK,
        fillGlow: 0.08,
        fillSweep: 0.14,
        haloOpacity: 0.35,
        ringOpacity: 0.92,
      }
    : {
        stroke: RADAR_LIME,
        fill: RADAR_LIME,
        fillGlow: 0.05,
        fillSweep: 0.2,
        haloOpacity: 0.16,
        ringOpacity: 0.95,
      };
}

function paintRadarLayers(map: maplibregl.Map, theme: MapTheme) {
  const p = radarPalette(theme);
  if (map.getLayer("radar-fill-glow")) {
    map.setPaintProperty("radar-fill-glow", "fill-color", p.fill);
    map.setPaintProperty("radar-fill-glow", "fill-opacity", p.fillGlow);
  }
  if (map.getLayer("radar-halo")) {
    map.setPaintProperty("radar-halo", "line-color", p.stroke);
    map.setPaintProperty("radar-halo", "line-opacity", p.haloOpacity);
  }
  if (map.getLayer("radar-ring")) {
    map.setPaintProperty("radar-ring", "line-color", p.stroke);
    map.setPaintProperty("radar-ring", "line-opacity", p.ringOpacity);
  }
  if (map.getLayer("radar-sweep-fill")) {
    map.setPaintProperty("radar-sweep-fill", "fill-color", p.fill);
    map.setPaintProperty("radar-sweep-fill", "fill-opacity", p.fillSweep);
  }
}

function syncRoiHeatmapOverlay(map: maplibregl.Map, data: MapFeatureCollection | null | undefined) {
  const empty: MapFeatureCollection = { type: "FeatureCollection", features: [] };
  const fc = data?.features?.length ? data : empty;
  if (map.getSource(ROI_HEATMAP_SOURCE)) {
    (map.getSource(ROI_HEATMAP_SOURCE) as maplibregl.GeoJSONSource).setData(fc);
    return;
  }
  if (!data?.features?.length) return;
  map.addSource(ROI_HEATMAP_SOURCE, { type: "geojson", data: fc });
  map.addLayer({
    id: `${ROI_HEATMAP_SOURCE}-glow`,
    type: "circle",
    source: ROI_HEATMAP_SOURCE,
    paint: {
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 7, 22, 10, 28, 12, 18],
      "circle-color": [
        "interpolate",
        ["linear"],
        ["get", "medianRoi"],
        3.5,
        "#7f1d1d",
        5.5,
        "#ea580c",
        7,
        "#ca8a04",
        8.5,
        "#65a30d",
        10,
        "#16a34a",
        12,
        "#e0fcb9",
      ],
      "circle-opacity": 0.22,
      "circle-blur": 0.85,
    },
  });
  map.addLayer({
    id: `${ROI_HEATMAP_SOURCE}-dots`,
    type: "circle",
    source: ROI_HEATMAP_SOURCE,
    paint: {
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 7, 10, 10, 14, 12, 9],
      "circle-color": [
        "interpolate",
        ["linear"],
        ["get", "medianRoi"],
        3.5,
        "#ef4444",
        5.5,
        "#f97316",
        7,
        "#eab308",
        8.5,
        "#84cc16",
        10,
        "#22c55e",
        12,
        "#e0fcb9",
      ],
      "circle-opacity": 0.72,
      "circle-stroke-width": 1.2,
      "circle-stroke-color": "#0f172a",
      "circle-stroke-opacity": 0.35,
    },
  });
}

function syncCensusOverlay(map: maplibregl.Map, data: MapFeatureCollection | null | undefined) {
  const empty: MapFeatureCollection = { type: "FeatureCollection", features: [] };
  const fc = data?.features?.length ? data : empty;
  if (map.getSource(CENSUS_SOURCE)) {
    (map.getSource(CENSUS_SOURCE) as maplibregl.GeoJSONSource).setData(fc);
    return;
  }
  if (!data?.features?.length) return;
  map.addSource(CENSUS_SOURCE, { type: "geojson", data: fc });
  map.addLayer({
    id: `${CENSUS_SOURCE}-fill`,
    type: "fill",
    source: CENSUS_SOURCE,
    paint: {
      "fill-color": "#7c3aed",
      "fill-opacity": 0.08,
    },
  });
  map.addLayer({
    id: `${CENSUS_SOURCE}-line`,
    type: "line",
    source: CENSUS_SOURCE,
    paint: {
      "line-color": "#6d28d9",
      "line-width": 1,
      "line-opacity": 0.45,
    },
  });
}

function circleFeature(center: [number, number], radiusM: number, segments = 96) {
  const [lng, lat] = center;
  const ring: [number, number][] = [];
  const latDeg = radiusM / 111_320;
  const lngDeg = radiusM / (111_320 * Math.cos((lat * Math.PI) / 180) || 1);
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    ring.push([lng + Math.cos(a) * lngDeg, lat + Math.sin(a) * latDeg]);
  }
  return {
    type: "FeatureCollection" as const,
    features: [{ type: "Feature" as const, geometry: { type: "Polygon" as const, coordinates: [ring] }, properties: {} }],
  };
}

/** Capas del radar: halo, relleno, anillo fluorescente y barrido giratorio. */
function ensureRadarLayers(map: maplibregl.Map) {
  for (const [id, src] of [
    ["radar-sweep", RADAR_SWEEP_SOURCE],
    ["radar-zone", RADAR_SOURCE],
  ] as const) {
    if (!map.getSource(src)) map.addSource(src, { type: "geojson", data: emptyFc() });
  }
  if (!map.getLayer("radar-fill-glow")) {
    map.addLayer({
      id: "radar-fill-glow",
      type: "fill",
      source: RADAR_SOURCE,
      paint: { "fill-color": "#e0fcb9", "fill-opacity": 0.05 },
    });
  }
  if (!map.getLayer("radar-halo")) {
    map.addLayer({
      id: "radar-halo",
      type: "line",
      source: RADAR_SOURCE,
      paint: {
        "line-color": "#e0fcb9",
        "line-width": 14,
        "line-opacity": 0.16,
        "line-blur": 10,
      },
    });
  }
  if (!map.getLayer("radar-ring")) {
    map.addLayer({
      id: "radar-ring",
      type: "line",
      source: RADAR_SOURCE,
      paint: { "line-color": "#e0fcb9", "line-width": 2.4, "line-opacity": 0.95 },
    });
  }
  if (!map.getLayer("radar-sweep-fill")) {
    map.addLayer({
      id: "radar-sweep-fill",
      type: "fill",
      source: RADAR_SWEEP_SOURCE,
      paint: { "fill-color": "#e0fcb9", "fill-opacity": 0.2 },
    });
  }
}

function emptyFc(): MapFeatureCollection {
  return { type: "FeatureCollection", features: [] };
}

function sweepFeature(center: [number, number], radiusM: number, angleDeg: number, spanDeg = 46) {
  const [lng, lat] = center;
  const latDeg = (radiusM / 111_320) * 1.0;
  const lngDeg = radiusM / (111_320 * Math.cos((lat * Math.PI) / 180) || 1);
  const pts: [number, number][] = [[lng, lat]];
  for (let a = angleDeg - spanDeg; a <= angleDeg; a += 4) {
    const r = (a * Math.PI) / 180;
    pts.push([lng + Math.cos(r) * lngDeg, lat + Math.sin(r) * latDeg]);
  }
  pts.push([lng, lat]);
  return {
    type: "FeatureCollection" as const,
    features: [{ type: "Feature" as const, geometry: { type: "Polygon" as const, coordinates: [pts] }, properties: {} }],
  };
}

export function RoiScanMap({
  pins = [],
  drawMode = false,  pickCenterMode = false,
  onMapCenterPick,
  polygon,
  onPolygonChange,
  onBboxChange,
  selectedId,
  onSelectPin,
  className = "h-full w-full",
  flyTo,
  showViewControls = true,
  maxPins = 120,
  zoneVisual = "radius",
  centerMarker = null,
  initialView = SPAIN_VIEW,
  autoFitPolygon = false,
  polygonFitKey = null,
  autoFitPins = false,
  mapFitBounds = null,
  fitKey = "",
  censusOverlay = null,
  roiHeatmapOverlay = null,
  initialTheme = "oscuro",
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const centerMarkerRef = useRef<maplibregl.Marker | null>(null);
  const zoneVisualRef = useRef(zoneVisual);
  const drawRingRef = useRef<[number, number][]>([]);
  const radarRef = useRef<HTMLDivElement | null>(null);
  const polygonRef = useRef(polygon);
  const drawModeRef = useRef(drawMode);
  const pickCenterModeRef = useRef(pickCenterMode);
  const onCenterPickRef = useRef(onMapCenterPick);
  const [mapReady, setMapReady] = useState(false);
  const [zoom, setZoom] = useState(BARCELONA_VIEW.zoom);
  const [theme, setTheme] = useState<MapTheme>(initialTheme);
  const [visual, setVisual] = useState<MapVisualMode>("2d");
  const themeRef = useRef<MapTheme>(initialTheme);
  const appliedThemeRef = useRef<MapTheme | null>(null);
  const wasDrawModeRef = useRef(false);
  const lastFitPolygonKeyRef = useRef<string | null>(null);
  const lastFitPinsKeyRef = useRef<string | null>(null);
  const lastExplicitFitKeyRef = useRef<string | null>(null);

  useEffect(() => {
    pickCenterModeRef.current = pickCenterMode;
  }, [pickCenterMode]);

  useEffect(() => {
    onCenterPickRef.current = onMapCenterPick;
  }, [onMapCenterPick]);

  useEffect(() => {
    drawModeRef.current = drawMode;
    const enteringDraw = drawMode && !wasDrawModeRef.current;
    wasDrawModeRef.current = drawMode;
    if (enteringDraw) {
      drawRingRef.current = [];
      const map = mapRef.current;
      if (map && mapReady) updateDrawLayer(map, [], false);
    }
  }, [drawMode, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (drawMode) {
      map.doubleClickZoom.disable();
    } else {
      map.doubleClickZoom.enable();
    }
  }, [drawMode, mapReady]);

  useEffect(() => {
    zoneVisualRef.current = zoneVisual;
  }, [zoneVisual]);

  const displayPins = useMemo(
    () =>
      // Scan: solo puntos con ROI real (evita 187/200 sin ROI en el mapa).
      layoutMapPins(
        pins.filter((p) => p.roi != null && p.roi > 0 && p.roi <= 50),
        { max: maxPins, zoom }
      ),
    [pins, maxPins, zoom]
  );

  useEffect(() => {
    polygonRef.current = polygon;
  }, [polygon]);
  const censusOverlayRef = useRef(censusOverlay);
  useEffect(() => {
    censusOverlayRef.current = censusOverlay;
  }, [censusOverlay]);
  const roiHeatmapOverlayRef = useRef(roiHeatmapOverlay);
  useEffect(() => {
    roiHeatmapOverlayRef.current = roiHeatmapOverlay;
  }, [roiHeatmapOverlay]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    syncRoiHeatmapOverlay(map, roiHeatmapOverlay ?? null);
    syncCensusOverlay(map, censusOverlay ?? null);
  }, [censusOverlay, roiHeatmapOverlay, mapReady]);

  const onBboxRef = useRef(onBboxChange);
  const onPolyRef = useRef(onPolygonChange);
  const onSelectRef = useRef(onSelectPin);

  useEffect(() => {
    onBboxRef.current = onBboxChange;
    onPolyRef.current = onPolygonChange;
    onSelectRef.current = onSelectPin;
  }, [onBboxChange, onPolygonChange, onSelectPin]);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: mapStyleFor(initialTheme),
      center: initialView.center,
      zoom: initialView.zoom,
      maxBounds: SPAIN_MAX_BOUNDS,
      minZoom: 4.5,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl(), "top-right");

    let bboxTimer: ReturnType<typeof setTimeout> | null = null;
    const emitBbox = (immediate = false) => {
      const z = map.getZoom();
      setZoom(z);
      const b = map.getBounds();
      const payload: [number, number, number, number] = [
        b.getWest(),
        b.getSouth(),
        b.getEast(),
        b.getNorth(),
      ];
      const fire = () => onBboxRef.current?.(payload, { zoom: z });
      if (immediate) {
        if (bboxTimer) clearTimeout(bboxTimer);
        fire();
        return;
      }
      if (bboxTimer) clearTimeout(bboxTimer);
      bboxTimer = setTimeout(fire, 300);
    };

    map.on("moveend", () => emitBbox(false));
    map.on("zoomend", () => emitBbox(false));
    map.once("load", () => {
      map.resize();
      appliedThemeRef.current = themeRef.current;
      paintRadarLayers(map, themeRef.current);
      syncRoiHeatmapOverlay(map, roiHeatmapOverlayRef.current ?? null);
      syncCensusOverlay(map, censusOverlayRef.current ?? null);
      setMapReady(true);
      emitBbox(true);
    });

    const ro = new ResizeObserver(() => {
      map.resize();
    });
    if (containerRef.current) ro.observe(containerRef.current);

    const onMapClick = (e: maplibregl.MapMouseEvent) => {
      const target = e.originalEvent.target as HTMLElement | null;
      if (target?.closest?.(".roi-pin, .map-view-controls, .map-draw-toolbar, .map-pick-hint")) return;

      const { lng, lat } = e.lngLat;
      if (!isInSpain(lng, lat)) return;

      if (pickCenterModeRef.current) {
        onCenterPickRef.current?.(lng, lat);
        return;
      }

      if (!drawModeRef.current) return;
      if (polygonRef.current) return;
      drawRingRef.current.push([lng, lat]);
      updateDrawLayer(map, drawRingRef.current, false);
    };

    const onMapDblClick = (e: maplibregl.MapMouseEvent) => {
      if (!drawModeRef.current) return;
      e.preventDefault();
      const ring = drawRingRef.current;
      if (ring.length < 3) return;
      const closed: ScanPolygon = {
        type: "Polygon",
        coordinates: [[...ring, ring[0]!]],
      };
      updateDrawLayer(map, ring, true);
      onPolyRef.current?.(closed);
    };

    map.on("click", onMapClick);
    map.on("dblclick", onMapDblClick);

    return () => {
      map.off("click", onMapClick);
      map.off("dblclick", onMapDblClick);
      ro.disconnect();
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      setMapReady(false);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (appliedThemeRef.current === theme) return;

    appliedThemeRef.current = theme;
    setMapReady(false);

    const onStyleReady = () => {
      map.resize();
      if (themeRef.current === "oscuro") {
        applyOscuroContrast(map);
      }
      paintRadarLayers(map, themeRef.current);
      syncRoiHeatmapOverlay(map, roiHeatmapOverlayRef.current ?? null);
      syncCensusOverlay(map, censusOverlayRef.current ?? null);
      const poly = polygonRef.current;
      if (poly) {
        const ring = poly.coordinates[0]!.slice(0, -1) as [number, number][];
        drawRingRef.current = ring;
        updateDrawLayer(map, ring, true);
      } else if (drawRingRef.current.length > 0) {
        updateDrawLayer(map, drawRingRef.current, drawRingRef.current.length >= 3);
      }
      setZoom(map.getZoom());
      setMapReady(true);
    };

    map.setStyle(mapStyleFor(theme));
    map.once("idle", onStyleReady);
  }, [theme, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    map.easeTo({
      pitch: visual === "3d" ? 52 : 0,
      bearing: visual === "3d" ? -24 : 0,
      duration: 600,
    });
  }, [visual, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !flyTo) return;
    map.flyTo({ center: flyTo.center, zoom: flyTo.zoom, essential: true, duration: 600 });
  }, [flyTo, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !mapFitBounds) return;
    const token = fitKey || JSON.stringify(mapFitBounds);
    if (lastExplicitFitKeyRef.current === token) return;
    lastExplicitFitKeyRef.current = token;
    map.fitBounds(mapFitBounds, { padding: 56, maxZoom: 15, duration: 0 });
  }, [mapFitBounds, mapReady, fitKey]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !autoFitPolygon || !polygon) return;
    const key =
      polygonFitKey != null && polygonFitKey !== ""
        ? polygonFitKey
        : JSON.stringify(polygon.coordinates[0]);
    if (lastFitPolygonKeyRef.current === key) return;
    lastFitPolygonKeyRef.current = key;
    const bounds = polygonBounds(polygon);
    map.fitBounds(bounds, { padding: 56, maxZoom: 15, duration: 700 });
  }, [polygon, mapReady, autoFitPolygon, polygonFitKey]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !autoFitPins || pins.length === 0) return;
    if (autoFitPolygon && polygon) return;
    const key = pins
      .map((p) => `${p.id}:${p.lng.toFixed(5)},${p.lat.toFixed(5)}`)
      .sort()
      .join("|");
    if (lastFitPinsKeyRef.current === key) return;
    lastFitPinsKeyRef.current = key;
    let minLng = pins[0]!.lng;
    let maxLng = pins[0]!.lng;
    let minLat = pins[0]!.lat;
    let maxLat = pins[0]!.lat;
    for (const p of pins) {
      if (p.lng < minLng) minLng = p.lng;
      if (p.lng > maxLng) maxLng = p.lng;
      if (p.lat < minLat) minLat = p.lat;
      if (p.lat > maxLat) maxLat = p.lat;
    }
    map.fitBounds(
      [
        [minLng, minLat],
        [maxLng, maxLat],
      ],
      { padding: 56, maxZoom: 15, duration: 700 }
    );
  }, [pins, mapReady, autoFitPins, autoFitPolygon, polygon]);

  function updateDrawLayer(map: maplibregl.Map, ring: [number, number][], closed: boolean) {
    const geojson =
      ring.length === 0
        ? { type: "FeatureCollection", features: [] }
        : closed && ring.length >= 3
          ? {
              type: "FeatureCollection",
              features: [
                {
                  type: "Feature",
                  geometry: { type: "Polygon", coordinates: [[...ring, ring[0]!]] },
                  properties: {},
                },
              ],
            }
          : {
              type: "FeatureCollection",
              features: [
                {
                  type: "Feature",
                  geometry: { type: "LineString", coordinates: ring },
                  properties: {},
                },
              ],
            };

    const radius = zoneVisualRef.current === "radius";
    // Radio de scan = radar fluorescente animado; polígono dibujado = verde tenue.
    if (radius) {
      if (map.getSource(POLY_SOURCE)) {
        (map.getSource(POLY_SOURCE) as maplibregl.GeoJSONSource).setData({
          type: "FeatureCollection",
          features: [],
        });
      }
      ensureRadarLayers(map);
      paintRadarLayers(map, themeRef.current);
      const isPoly = geojson.features[0]?.geometry?.type === "Polygon";
      const coords = geojson.features[0]?.geometry as { coordinates?: number[][][] } | undefined;
      const ring = isPoly ? (coords?.coordinates?.[0] as number[][]) ?? [] : [];
      const zone =
        ring.length > 2
          ? {
              type: "FeatureCollection" as const,
              features: [
                {
                  type: "Feature" as const,
                  geometry: { type: "Polygon" as const, coordinates: [ring] },
                  properties: {},
                },
              ],
            }
          : emptyFc();
      (map.getSource(RADAR_SOURCE) as maplibregl.GeoJSONSource).setData(zone);
      if (radarRef.current && ring.length > 2) {
        radarRef.current.hidden = true;
      }
      return;
    }
    if (map.getSource(RADAR_SOURCE)) {
      (map.getSource(RADAR_SOURCE) as maplibregl.GeoJSONSource).setData(emptyFc());
      (map.getSource(RADAR_SWEEP_SOURCE) as maplibregl.GeoJSONSource).setData(emptyFc());
    }
    if (map.getSource(POLY_SOURCE)) {
      (map.getSource(POLY_SOURCE) as maplibregl.GeoJSONSource).setData(geojson);
      if (map.getLayer(`${POLY_SOURCE}-fill`)) {
        map.setPaintProperty(`${POLY_SOURCE}-fill`, "fill-color", "#e0fcb9");
        map.setPaintProperty(`${POLY_SOURCE}-fill`, "fill-opacity", 0.08);
        map.setPaintProperty(`${POLY_SOURCE}-line`, "line-color", "#e0fcb9");
        map.setPaintProperty(`${POLY_SOURCE}-line`, "line-width", 2);
      }
    } else {
      map.addSource(POLY_SOURCE, { type: "geojson", data: geojson });
      map.addLayer({
        id: `${POLY_SOURCE}-fill`,
        type: "fill",
        source: POLY_SOURCE,
        paint: { "fill-color": "#e0fcb9", "fill-opacity": 0.08 },
        filter: ["==", ["geometry-type"], "Polygon"],
      });
      map.addLayer({
        id: `${POLY_SOURCE}-line`,
        type: "line",
        source: POLY_SOURCE,
        paint: { "line-color": "#e0fcb9", "line-width": 2 },
      });
    }
  }

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (!polygon) {
      if (!drawModeRef.current) updateDrawLayer(map, [], false);
      return;
    }
    if (drawModeRef.current && drawRingRef.current.length > 0 && drawRingRef.current.length < 3) {
      return;
    }
    const ring = polygon.coordinates[0]!.slice(0, -1) as [number, number][];
    drawRingRef.current = ring;
    updateDrawLayer(map, ring, true);
  }, [polygon, mapReady, zoneVisual]);

  /**
   * Radar giratorio: barrido fluorescente dentro del círculo de la zona.
   * Se detiene si el usuario prefiere movimiento reducido.
   */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !polygon || zoneVisual !== "radius") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const ring = polygon.coordinates[0]?.slice(0, -1) as [number, number][] | undefined;
    if (!ring || ring.length < 3) return;
    let cx = 0;
    let cy = 0;
    for (const [lng, lat] of ring) {
      cx += lng;
      cy += lat;
    }
    cx /= ring.length;
    cy /= ring.length;
    const center: [number, number] = [cx, cy];
    let radiusM = 0;
    for (const [lng, lat] of ring) {
      const dx = (lng - cx) * 111_320 * Math.cos((cy * Math.PI) / 180);
      const dy = (lat - cy) * 111_320;
      radiusM = Math.max(radiusM, Math.hypot(dx, dy));
    }
    if (!radiusM) return;

    ensureRadarLayers(map);
    paintRadarLayers(map, themeRef.current);
    (map.getSource(RADAR_SOURCE) as maplibregl.GeoJSONSource).setData(
      circleFeature(center, radiusM)
    );

    let angle = 0;
    let raf = 0;
    const t0 = performance.now();
    const tick = () => {
      if (!map.getSource(RADAR_SWEEP_SOURCE)) return;
      angle = ((performance.now() - t0) / 16) % 360; // ~4 s por vuelta
      (map.getSource(RADAR_SWEEP_SOURCE) as maplibregl.GeoJSONSource).setData(
        sweepFeature(center, radiusM, angle)
      );
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [polygon, mapReady, zoneVisual]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      return;
    }
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const compact = zoom < 13;
    for (const p of displayPins) {
      // Scan: sin ROI real no se pinta el punto en el mapa.
      if (p.roi == null || !(p.roi > 0 && p.roi <= 50)) continue;
      const el = document.createElement("button");
      el.type = "button";
      const conf = (p.rentConfidence ?? "").toLowerCase();
      const confClass =
        conf === "high" || conf === "alta"
          ? " conf-high"
          : conf === "low" || conf === "baja"
            ? " conf-low"
            : conf
              ? " conf-med"
              : "";
      const approx =
        p.geocodeQuality != null && p.geocodeQuality >= 5 && zoom >= 14 ? " approx-geo" : "";
      el.className = `roi-pin${compact ? " compact" : ""}${confClass}${approx}${selectedId === p.id ? " selected" : ""}`;
      const priceShort =
        p.price >= 1_000_000
          ? `€${(p.price / 1_000_000).toFixed(1)}M`
          : p.price >= 1000
            ? `€${Math.round(p.price / 1000)}K`
            : `€${p.price}`;
      const hasRoi = p.roi != null && p.roi > 0 && p.roi <= 50;
      const roi = hasRoi ? `${p.roi!.toFixed(1)}%` : priceShort;
      const rent =
        !compact && p.rentEst ? ` · ${Math.round(p.rentEst)}€` : "";
      el.textContent = compact || !hasRoi ? roi : `${roi} ROI${rent}`;
      el.title = hasRoi
        ? `${p.roi!.toFixed(1)}% ROI · ${priceShort}${p.rentEst ? ` · ${Math.round(p.rentEst)}€/mes` : ""}`
        : `${priceShort}${p.rentEst ? ` · ${Math.round(p.rentEst)}€/mes est.` : ""}`;
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        ev.preventDefault();
        onSelectRef.current?.(p.id);
      });
      el.addEventListener("mousedown", (ev) => ev.stopPropagation());
      el.addEventListener("dblclick", (ev) => ev.stopPropagation());
      const marker = new maplibregl.Marker({ element: el, anchor: "bottom" })
        .setLngLat([p.lng, p.lat])
        .addTo(map);
      markersRef.current.push(marker);
    }
  }, [displayPins, mapReady, selectedId, zoom]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    radarRef.current?.remove();
    radarRef.current = null;
    if (!centerMarker) return;
    const size = 200;
    const el = document.createElement("div");
    el.className = "brasa-radar-marker";
    el.style.cssText = `width:${size}px;height:${size}px;pointer-events:none;position:relative`;
    el.innerHTML = `
      <svg viewBox="0 0 200 200" width="${size}" height="${size}" aria-hidden="true">
        <g class="brasa-radar-pulse" style="transform-origin:100px 100px">
          <circle cx="100" cy="100" r="95" fill="none" stroke="#e0fcb9" stroke-width="1" stroke-opacity=".55"/>
        </g>
        <circle cx="100" cy="100" r="70" fill="none" stroke="#e0fcb9" stroke-width=".6" stroke-opacity=".22"/>
        <circle cx="100" cy="100" r="45" fill="none" stroke="#e0fcb9" stroke-width=".6" stroke-opacity=".22"/>
        <line x1="100" y1="5" x2="100" y2="195" stroke="#e0fcb9" stroke-width=".5" stroke-opacity=".18"/>
        <line x1="5" y1="100" x2="195" y2="100" stroke="#e0fcb9" stroke-width=".5" stroke-opacity=".18"/>
        <g class="brasa-radar-sweep" style="transform-origin:100px 100px">
          <path d="M100 100 L100 5 A95 95 0 0 1 168 32 Z" fill="#e0fcb9" fill-opacity=".16"/>
          <line x1="100" y1="100" x2="100" y2="5" stroke="#e0fcb9" stroke-width="1.6" stroke-opacity=".95"/>
        </g>
        <circle cx="100" cy="100" r="3" fill="#e0fcb9"/>
      </svg>`;
    radarRef.current = el;
    new maplibregl.Marker({ element: el, anchor: "center" })
      .setLngLat([centerMarker.lng, centerMarker.lat])
      .addTo(map);
    return () => {
      el.remove();
      radarRef.current = null;
    };
  }, [centerMarker, mapReady]);

  function closePolygon() {
    const map = mapRef.current;
    const ring = drawRingRef.current;
    if (!map || ring.length < 3) return;
    const closed: ScanPolygon = {
      type: "Polygon",
      coordinates: [[...ring, ring[0]!]],
    };
    updateDrawLayer(map, ring, true);
    onPolyRef.current?.(closed);
  }

  function resetDraw() {
    drawRingRef.current = [];
    const map = mapRef.current;
    if (map) updateDrawLayer(map, [], false);
    onPolyRef.current?.(null);
  }

  return (
    <div
      className={`map-surface relative h-full min-h-0 ${pickCenterMode ? "cursor-crosshair" : ""} ${className}`}
      data-map-theme={theme}
    >
      <div
        ref={containerRef}
        className={`absolute inset-0 h-full w-full ${
          theme === "oscuro" ? "bg-[#1e2128]" : theme === "satelite" ? "bg-void" : "bg-raised"
        }`}
      />
      {showViewControls && (
        <MapViewControls theme={theme} visual={visual} onTheme={setTheme} onVisual={setVisual} />
      )}
      {pickCenterMode && !drawMode && (
        <div className="map-pick-hint pointer-events-none absolute bottom-4 left-4 right-4 flex justify-center sm:left-4 sm:right-auto sm:justify-start">
          <span className="max-w-md rounded-lg bg-raised/90 px-4 py-2.5 text-center text-xs font-medium text-white shadow-lg sm:text-left">
            Un clic en el mapa = centro del scan · Ajusta el radio en el panel
          </span>
        </div>
      )}
      {drawMode && (
        <div className="map-draw-toolbar absolute bottom-4 left-4 flex max-w-lg flex-wrap gap-2">
          <button
            type="button"
            onClick={closePolygon}
            className="rounded-lg bg-raised px-4 py-2 text-sm font-medium text-white shadow"
          >
            Cerrar zona
          </button>
          <button
            type="button"
            onClick={() => {
              drawRingRef.current = drawRingRef.current.slice(0, -1);
              const map = mapRef.current;
              if (map) updateDrawLayer(map, drawRingRef.current, false);
            }}
            className="rounded-lg border border-line bg-surface px-4 py-2 text-sm shadow"
          >
            Deshacer punto
          </button>
          <button
            type="button"
            onClick={resetDraw}
            className="rounded-lg border border-line bg-surface px-4 py-2 text-sm shadow"
          >
            Borrar
          </button>
          <span className="rounded-lg bg-raised px-3 py-2 text-xs text-ink-muted shadow">
            Clic en el mapa = vértice · doble clic o «Cerrar zona» (mín. 3) · los pins se seleccionan sin dibujar
          </span>
        </div>
      )}
    </div>
  );
}
