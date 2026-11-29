import type { ReactNode } from "react";
import { cn } from "@/lib/ui/cn";

/**
 * Marco fino con el título sobre el borde (estilo ClubFunding). El título
 * pinta el color de fondo de la sección para «cortar» la línea.
 */
export function FramedModule({
  title,
  icon,
  children,
  className,
  bodyClassName,
  accent = false,
  as: Tag = "section",
}: {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  /** Borde lima (solo sobre negro) o negro (sobre marfil): módulo destacado. */
  accent?: boolean;
  as?: "section" | "div" | "article";
}) {
  const id = `fm-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <Tag
      aria-labelledby={id}
      className={cn(
        "relative rounded-frame border bg-[var(--ds-surface)] px-5 pb-5 pt-7 sm:px-6",
        accent ? "border-[var(--ds-accent-line)]" : "border-[var(--ds-line-strong)]",
        className
      )}
    >
      <h3
        id={id}
        className="absolute -top-3 left-4 inline-flex items-center gap-2 bg-[var(--ds-bg)] px-3 font-heading text-sm font-medium text-[var(--ds-fg)]"
      >
        {icon ? <span className="text-[var(--ds-mute)]">{icon}</span> : null}
        {title}
      </h3>
      <div className={bodyClassName}>{children}</div>
    </Tag>
  );
}
