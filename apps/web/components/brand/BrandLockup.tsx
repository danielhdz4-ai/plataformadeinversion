import Image from "next/image";
import { cn } from "@/lib/ui/cn";

/** Cabecera: isotipo + «Radar Inversión» en Montserrat 700, una sola línea. */
export function BrandLockupHorizontal({
  className,
  size = 32,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Image src="/brand/isotipo.svg" alt="" width={size} height={size} unoptimized />
      <span className="font-heading text-base font-bold tracking-[-0.01em] text-white">
        Radar <span className="text-lime-300">Inversión</span>
      </span>
    </span>
  );
}

/** Pie: logotipo en dos líneas (SVG con texto vectorizado). */
export function BrandLogoStacked({
  className,
  width = 160,
}: {
  className?: string;
  width?: number;
}) {
  return (
    <Image
      src="/brand/logo.svg"
      alt="Radar Inversión"
      width={width}
      height={Math.round(width * (183.1 / 491.4))}
      unoptimized
      className={className}
    />
  );
}
