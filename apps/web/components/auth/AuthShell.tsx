import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLockupHorizontal } from "@/components/brand/BrandLockup";
import { IMAGES } from "@/lib/images";

const POINTS = [
  "Score de 0 a 100 explicado punto a punto",
  "ROI neto con ITP e hipoteca",
  "Datos de Catastro, Notariado e INE",
];

/** Pantalla dividida: panel oscuro de marca y formulario sobre marfil. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const img = IMAGES["interior-calido"];
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="ds ds-dark relative hidden overflow-hidden lg:block">
        <Image
          src={img.src}
          alt=""
          fill
          sizes="50vw"
          priority
          placeholder="blur"
          blurDataURL={img.blurDataURL}
          className="object-cover"
          style={{ objectPosition: img.objectPosition }}
        />
        <div aria-hidden="true" className="absolute inset-0 bg-black/65" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Link href="/" aria-label="Radar Inversión, inicio">
            <BrandLockupHorizontal size={36} />
          </Link>
          <div className="max-w-md">
            <p className="font-heading text-4xl leading-tight font-light text-white [text-wrap:balance]">
              Invierte en vivienda con datos, no con intuición.
            </p>
            <ul className="mt-8 space-y-3 text-sm text-white/75">
              {POINTS.map((p) => (
                <li key={p} className="flex gap-3">
                  <span aria-hidden="true" className="mt-2.5 h-px w-4 shrink-0 bg-lime-300" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-white/50">Información y estimaciones basadas en datos públicos. No es asesoramiento financiero.</p>
        </div>
      </aside>
      <main id="contenido" className="ds ds-light flex flex-col px-6 py-10 sm:px-12">
        <div className="mb-10 lg:hidden">
          <Link href="/" className="inline-flex items-center gap-2.5" aria-label="Radar Inversión, inicio">
            <Image src="/brand/isotipo-dark.svg" alt="" width={32} height={32} unoptimized />
            <span className="font-heading text-base font-bold">
              Radar Inversión
            </span>
          </Link>
        </div>
        <div className="m-auto w-full max-w-md py-8">
          <h1 className="font-heading text-3xl font-light">{title}</h1>
          {subtitle ? <p className="mt-3 text-[var(--ds-mute)]">{subtitle}</p> : null}
          <div className="mt-8">{children}</div>
        </div>
        <p className="text-center text-xs text-[var(--ds-mute)]">
          <Link href="/legal/terminos" className="underline underline-offset-4">
            Términos
          </Link>
          {" · "}
          <Link href="/legal/privacidad" className="underline underline-offset-4">
            Privacidad
          </Link>
          {" · "}
          <Link href="/" className="underline underline-offset-4">
            Volver a la web
          </Link>
        </p>
      </main>
    </div>
  );
}
