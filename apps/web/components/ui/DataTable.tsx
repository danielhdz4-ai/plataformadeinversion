import type { ReactNode } from "react";
import { cn } from "@/lib/ui/cn";

export type DataRow = {
  label: string;
  value: ReactNode;
  /** Cifra negativa: único uso permitido del rojo apagado. */
  negative?: boolean;
  /** Resalta la fila (peso mayor). */
  strong?: boolean;
};

/** Filas etiqueta/valor separadas por líneas finas. Cifras tabulares. */
export function DataTable({
  rows,
  className,
  caption,
}: {
  rows: DataRow[];
  className?: string;
  caption?: string;
}) {
  return (
    <dl className={cn("w-full text-sm", className)} aria-label={caption}>
      {rows.map((row, i) => (
        <div
          key={row.label}
          className={cn(
            "flex items-baseline justify-between gap-4 py-3",
            i > 0 && "border-t border-[var(--ds-line)]"
          )}
        >
          <dt className="text-[var(--ds-mute)]">{row.label}</dt>
          <dd
            className={cn(
              "tnum text-right",
              row.strong ? "font-medium" : "font-normal",
              row.negative && "text-negative"
            )}
          >
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
