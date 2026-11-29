const STEPS = [
  "Importando anuncios del barrio (todos los portales activos)",
  "Calculando alquiler y ROI por piso",
  "Preparando ranking en tu zona",
] as const;

export function ScanProgressOverlay({ activeStep = 1 }: { activeStep?: number }) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-raised/80 p-6">
      <div className="w-full max-w-md rounded-xl border border-line bg-surface p-8 shadow-lg">
        <h2 className="text-lg font-semibold text-ink">Escaneando tu zona</h2>
        <ol className="mt-6 space-y-4">
          {STEPS.map((label, i) => {
            const done = i < activeStep;
            const current = i === activeStep;
            return (
              <li key={label} className="flex gap-3 text-sm text-ink-muted">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    done ? "bg-raised text-white" : current ? "bg-raised text-white" : "bg-raised"
                  }`}
                >
                  {done ? "✓" : i + 1}
                </span>
                {label}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
