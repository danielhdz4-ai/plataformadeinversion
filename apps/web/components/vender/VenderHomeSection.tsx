import Link from "next/link";
import { SectionShell } from "@/components/ui/SectionShell";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { ASSET_TYPES } from "@/content/vender";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/marketing/Reveal";
import { AssetPictogram } from "./AssetPictogram";

export function VenderHomeSection() {
  return (
    <SectionShell variant="light" labelledBy="home-vender">
      <Reveal>
        <p className="text-xs tracking-[0.14em] text-[var(--ds-mute)] uppercase">Propietarios</p>
        <h2 id="home-vender" className="mt-3 max-w-2xl font-heading text-headline font-light">
          ¿Tienes un solar, un local, una nave o un piso difícil de vender?
        </h2>
        <p className="mt-4 max-w-2xl text-[var(--ds-mute)]">
          Presentación confidencial a inversores patrimoniales en Barcelona y área metropolitana. Sin publicar sin tu
          permiso.
        </p>
      </Reveal>
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ASSET_TYPES.map((a, i) => (
          <Reveal key={a.id} delay={i * 0.05}>
            <Link
              href={`/vender/${a.slug}`}
              className="overflow-hidden rounded-xl border border-[var(--ds-line)] transition hover:border-[var(--ds-fg)]"
            >
              <ImageSlot id={a.heroImageId} ratio="16/9" overlay={38} rounded={false} />
              <div className="flex items-center gap-3 p-4">
                <AssetPictogram id={a.id} size={36} className="text-[var(--ds-fg)]" />
                <span className="text-sm font-medium">{a.h1.replace(/^Vende tu /, "").replace(/^Vende /, "")}</span>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
      <div className="mt-10 flex flex-wrap gap-3">
        <Button href="/vender">Vender mi inmueble</Button>
        <Button href="/vender/barcelona" variant="secondary">
          Enfoque Barcelona
        </Button>
        <Link
          href="/vender/barcelona/inmueble-a-reformar"
          className="self-center text-sm font-medium underline underline-offset-4 text-[var(--ds-mute)] hover:text-[var(--ds-fg)]"
        >
          Vender a reformar en Barcelona
        </Link>
      </div>
    </SectionShell>
  );
}