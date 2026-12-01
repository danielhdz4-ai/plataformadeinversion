"use client";

import { AnalysisProgress, type ProgressStep } from "@/components/ui/AnalysisProgress";

const STEPS: ProgressStep[] = [
  {
    label: "Importando anuncios del barrio",
    detail: "Consultando todos los portales activos en la zona seleccionada",
  },
  {
    label: "Calculando alquiler y rentabilidad",
    detail: "Comparables de alquiler, coste real de compra e impuestos por piso",
  },
  {
    label: "Valorando frente al mercado",
    detail: "Precios de compraventa del Notariado y descuento sobre valoración",
  },
  {
    label: "Preparando el ranking de tu zona",
    detail: "Ordenando por score de oportunidad",
  },
];

export function ScanProgressOverlay({ activeStep = 0 }: { activeStep?: number }) {
  return (
    <AnalysisProgress
      variant="overlay"
      title="Escaneando tu zona"
      subtitle="Radar Inversión · análisis de mercado"
      steps={STEPS}
      activeIndex={activeStep}
    />
  );
}
