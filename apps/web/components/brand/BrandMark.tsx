import Image from "next/image";

/** Isotipo oficial (círculo de radar + casa). Se mantiene el nombre por compatibilidad con la plataforma. */
export function BrandMark({ size = 28, className = "" }: { size?: number; className?: string; animated?: boolean }) {
  return (
    <Image
      src="/brand/isotipo.svg"
      alt="Radar Inversión"
      width={size}
      height={size}
      unoptimized
      className={className}
    />
  );
}

/** Logotipo horizontal: isotipo + nombre en una línea. */
export function BrandLogo({
  className = "",
  size = 28,
  compact = false,
}: {
  className?: string;
  size?: number;
  compact?: boolean;
}) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <BrandMark size={size} />
      {!compact && (
        <span className="font-heading text-[15px] font-bold leading-tight tracking-[-0.01em] text-ink">
          Radar <span className="text-lime">Inversión</span>
        </span>
      )}
    </span>
  );
}
