import type { ReactNode } from "react";
import { cn } from "@/lib/ui/cn";

/**
 * Cifra grande y ligera con etiqueta. `highlight` es el UN dato destacado de la
 * pantalla: lima sobre negro, o fondo lima con texto negro sobre marfil.
 * Si `value` es nulo no se renderiza nada (regla «datos reales o nada»).
 */
export function StatNumber({
  value,
  label,
  hint,
  highlight = false,
  negative = false,
  size = "lg",
  className,
}: {
  value: ReactNode | null | undefined;
  label: string;
  hint?: string;
  highlight?: boolean;
  negative?: boolean;
  size?: "md" | "lg";
  className?: string;
}) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <span
        className={cn(
          "tnum font-heading font-light leading-none",
          size === "lg" ? "text-headline" : "text-title",
          negative && "text-negative",
          highlight && "ds-stat-highlight"
        )}
      >
        {value}
      </span>
      <span className="text-xs tracking-[0.14em] text-[var(--ds-mute)] uppercase">{label}</span>
      {hint ? <span className="text-xs text-[var(--ds-mute)]">{hint}</span> : null}
    </div>
  );
}
