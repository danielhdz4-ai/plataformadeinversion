"use client";

import { AnalysisProgress, useAutoStep, type ProgressStep } from "@/components/ui/AnalysisProgress";

const STEPS: ProgressStep[] = [
  { label: "Delimitando la zona de búsqueda", detail: "Aplicando tu radio y tus filtros" },
  { label: "Recopilando anuncios", detail: "Idealista, Fotocasa, Pisos.com y más portales" },
  { label: "Calculando alquiler y rentabilidad", detail: "Comparables de alquiler y coste real de compra" },
  { label: "Ordenando por oportunidad", detail: "Score, descuento sobre valoración y ROI" },
];

/** Panel mientras se lanza un scan desde el asistente. */
export function ScanRunProgress() {
  const index = useAutoStep(STEPS.length, true, 2600);
  return (
    <AnalysisProgress
      variant="overlay"
      title="Lanzando tu scan"
      subtitle="Radar Inversión · análisis de zona"
      steps={STEPS}
      activeIndex={index}
    />
  );
}
