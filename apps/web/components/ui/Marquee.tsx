import type { ReactNode } from "react";
import { cn } from "@/lib/ui/cn";

/**
 * Cinta infinita en CSS puro. El contenido se duplica (la copia va con
 * `aria-hidden` e `inert`) para el bucle sin saltos. Se pausa al pasar el ratón
 * o con foco dentro y se desactiva con `prefers-reduced-motion`.
 */
export function Marquee({
  children,
  reverse = false,
  seconds = 60,
  className,
  label,
}: {
  children: ReactNode;
  reverse?: boolean;
  seconds?: number;
  className?: string;
  label?: string;
}) {
  return (
    <div
      className={cn("ds-marquee relative overflow-hidden", className)}
      role="group"
      aria-label={label}
    >
      <div
        className={cn("ds-marquee-track flex w-max animate-marquee", reverse && "ds-marquee-reverse")}
        style={{ animationDuration: `${seconds}s` }}
      >
        <div className="flex shrink-0 gap-4 pr-4">{children}</div>
        <div className="flex shrink-0 gap-4 pr-4" aria-hidden="true" inert>
          {children}
        </div>
      </div>
    </div>
  );
}
