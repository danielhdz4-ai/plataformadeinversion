import type { ReactNode } from "react";
import { cn } from "@/lib/ui/cn";

export type PillVariant = "outline" | "solid" | "lime";

const VARIANTS: Record<PillVariant, string> = {
  outline: "border border-[var(--ds-line-strong)] text-[var(--ds-fg)]",
  solid: "bg-[var(--ds-fg)] text-[var(--ds-bg)]",
  lime: "bg-lime-300 text-lime-ink",
};

/** Chip de categoría pequeño. Es el único elemento con radio 999 px. */
export function Pill({
  children,
  variant = "outline",
  className,
}: {
  children: ReactNode;
  variant?: PillVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium leading-none",
        VARIANTS[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
