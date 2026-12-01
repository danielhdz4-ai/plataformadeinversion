import type { ReactNode } from "react";
import { SectionShell } from "@/components/ui/SectionShell";
import { cn } from "@/lib/ui/cn";

/** Contenedor de texto largo con tipografía editorial. */
export function Prose({
  children,
  variant = "light",
  className,
}: {
  children: ReactNode;
  variant?: "dark" | "light";
  className?: string;
}) {
  return (
    <SectionShell variant={variant} className="!py-14 md:!py-20">
      <div className={cn("ds-prose mx-auto max-w-3xl", className)}>{children}</div>
    </SectionShell>
  );
}
