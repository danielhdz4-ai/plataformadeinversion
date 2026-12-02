import { ZONE_STOCK_TARGET } from "@/lib/map/cp-zone-stock";

export type ZoneLiveIngestMode = "smart" | "always" | "off";

export function parseZoneLiveIngestMode(raw?: string | null): ZoneLiveIngestMode {
  const v = (raw ?? "smart").trim().toLowerCase();
  if (v === "1" || v === "always" || v === "on") return "always";
  if (v === "0" || v === "off" || v === "false") return "off";
  return "smart";
}

/**
 * Importación en segundo plano: en `smart` solo CP frío o stock muy bajo
 * (misma UX de “actualizando…” pero sin scrape en cada visita).
 */
export function allowZoneBackgroundIngest(opts: {
  mode?: ZoneLiveIngestMode;
  staleZone: boolean;
  totalInZone: number;
}): boolean {
  const mode = opts.mode ?? parseZoneLiveIngestMode(process.env.ZONE_LIVE_INGEST);
  if (mode === "off") return false;
  if (mode === "always") return true;
  if (opts.staleZone) return true;
  const minStock = Number(process.env.ZONE_SMART_INGEST_MIN_STOCK ?? "35");
  return opts.totalInZone < Math.min(minStock, ZONE_STOCK_TARGET);
}