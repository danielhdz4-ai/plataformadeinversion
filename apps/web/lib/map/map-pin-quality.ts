import { HEURISTIC_GROSS_ROI_PCT } from "@/lib/listing/display-roi";

export type MapPinQualityInput = {
  roi: number | null;
  rentEst: number | null;
  rentConfidence: string | null;
  comparablesCount?: number | null;
};

/** Pines del mapa/scan: renta + confianza + sin ROI sospechoso (>7,8 % heurístico). */
export function passesMapPinQualityGate(input: MapPinQualityInput): boolean {
  const rent = input.rentEst;
  if (rent == null || !Number.isFinite(rent) || rent < 150) return false;

  const conf = String(input.rentConfidence ?? "").toLowerCase();
  if (conf === "low" || conf === "") return false;

  const roi = input.roi;
  if (roi == null || !Number.isFinite(roi) || roi <= 0 || roi > 50) return false;

  if (roi > 7.8) return false;

  const comps = input.comparablesCount ?? 0;
  if (
    comps < 3 &&
    Math.abs(roi - HEURISTIC_GROSS_ROI_PCT) < 0.35
  ) {
    return false;
  }

  return true;
}