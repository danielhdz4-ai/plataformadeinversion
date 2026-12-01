import { Button } from "@/components/ui/Button";
import { SectionShell } from "@/components/ui/SectionShell";

export default function NotFound() {
  return (
    <SectionShell variant="dark" className="!pt-44 !pb-32" labelledBy="nf-title">
      <p className="mb-4 text-xs tracking-[0.14em] text-[var(--ds-mute)] uppercase">Error 404</p>
      <h1 id="nf-title" className="max-w-2xl font-heading text-headline font-light">
        Esta página no está en el radar
      </h1>
      <p className="mt-6 max-w-xl text-white/70">
        Puede que el enlace haya cambiado o que nunca haya existido. Vuelve al inicio o explora las oportunidades.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button href="/">Volver al inicio</Button>
        <Button href="/oportunidades" variant="secondary">
          Ver oportunidades
        </Button>
      </div>
    </SectionShell>
  );
}
