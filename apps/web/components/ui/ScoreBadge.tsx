import { cn } from "@/lib/ui/cn";

export type ScoreLevel = "high" | "mid" | "low";

export function scoreLevel(score: number): ScoreLevel {
  if (score >= 70) return "high";
  if (score >= 40) return "mid";
  return "low";
}

const LEVEL_CLASS: Record<ScoreLevel, string> = {
  high: "bg-ink-950 text-white ring-1 ring-white/25",
  mid: "bg-ink-700 text-white ring-1 ring-white/10",
  low: "bg-black/35 text-white/85 ring-1 ring-white/40 backdrop-blur-[2px]",
};

/**
 * Score 0–100 en tonos de la paleta: ≥ 70 negro con punto lima, 40–69 grafito,
 * < 40 contorno gris. Nunca semáforo de colores. Sin score no se renderiza.
 */
export function ScoreBadge({
  score,
  size = "md",
  className,
}: {
  score: number | null | undefined;
  size?: "sm" | "md";
  className?: string;
}) {
  if (score == null || !Number.isFinite(score)) return null;
  const value = Math.min(100, Math.max(0, Math.round(score)));
  const level = scoreLevel(value);
  return (
    <span
      role="img"
      aria-label={`Score ${value} de 100`}
      className={cn(
        "tnum inline-flex items-center gap-1.5 rounded-full font-medium leading-none",
        size === "md" ? "h-8 px-3 text-sm" : "h-6 px-2.5 text-xs",
        LEVEL_CLASS[level],
        className
      )}
    >
      {level === "high" ? (
        <span aria-hidden="true" className="size-1.5 rounded-full bg-lime-300" />
      ) : null}
      <span aria-hidden="true">{value}</span>
    </span>
  );
}
