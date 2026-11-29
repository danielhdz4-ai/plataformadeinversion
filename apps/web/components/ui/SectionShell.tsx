import type { ReactNode } from "react";
import { cn } from "@/lib/ui/cn";

export type SectionVariant = "dark" | "light";

/**
 * Sección de la web pública. Alterna negro mate y blanco roto; los hijos del
 * sistema de diseño (FramedModule, DataTable, Pill…) heredan la paleta por
 * variables CSS `--ds-*`. La clase `ds` aísla los titulares de las reglas
 * globales de la plataforma.
 */
export function SectionShell({
  variant = "dark",
  id,
  children,
  className,
  innerClassName,
  labelledBy,
  bleed = false,
}: {
  variant?: SectionVariant;
  id?: string;
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  labelledBy?: string;
  /** Sin contenedor interno: el contenido ocupa todo el ancho (bandas a sangre). */
  bleed?: boolean;
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn(
        "ds relative",
        variant === "dark" ? "ds-dark" : "ds-light",
        "py-16 md:py-24",
        className
      )}
    >
      {bleed ? (
        children
      ) : (
        <div className={cn("mx-auto w-full max-w-[1280px] px-5 sm:px-8", innerClassName)}>
          {children}
        </div>
      )}
    </section>
  );
}
