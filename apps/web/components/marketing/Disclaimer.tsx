import { RISK_NOTICE } from "@/lib/legal-config";
import { cn } from "@/lib/ui/cn";

export function Disclaimer({ className, short = false }: { className?: string; short?: boolean }) {
  return (
    <p className={cn("text-xs leading-relaxed text-[var(--ds-mute)]", className)}>
      {short
        ? "Estimaciones basadas en datos públicos. No constituye asesoramiento financiero. Invertir conlleva riesgos."
        : RISK_NOTICE}
    </p>
  );
}
