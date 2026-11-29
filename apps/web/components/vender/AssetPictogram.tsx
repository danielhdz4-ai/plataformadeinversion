import type { ReactNode } from "react";
import type { AssetTypeId } from "@/content/vender";
import { cn } from "@/lib/ui/cn";

const PATHS: Record<AssetTypeId, ReactNode> = {
  solares: (
    <>
      <rect x="6" y="26" width="36" height="8" rx="1" />
      <path d="M8 26V18h12l8 8" />
      <circle cx="40" cy="14" r="4" className="fill-lime-300 stroke-none" />
    </>
  ),
  "locales-comerciales": (
    <>
      <rect x="8" y="14" width="32" height="20" rx="1" />
      <rect x="14" y="22" width="10" height="12" />
      <rect x="28" y="22" width="8" height="8" className="fill-lime-300 stroke-none" />
    </>
  ),
  "naves-industriales": (
    <>
      <path d="M6 32h36M8 32V20l16-10 16 10v12" />
      <rect x="18" y="24" width="12" height="8" className="fill-lime-300 stroke-none" />
    </>
  ),
  "pisos-a-reformar": (
    <>
      <rect x="10" y="12" width="28" height="24" rx="1" />
      <path d="M10 32h28M18 12v8M26 12v8" strokeDasharray="2 3" />
    </>
  ),
  "pisos-con-inquilinos": (
    <>
      <rect x="8" y="14" width="32" height="20" rx="1" />
      <circle cx="24" cy="22" r="4" />
      <path d="M16 30c2-4 20-4 16 0" />
    </>
  ),
  edificios: (
    <>
      <rect x="14" y="10" width="10" height="26" />
      <rect x="26" y="16" width="10" height="20" />
      <rect x="20" y="24" width="4" height="4" className="fill-lime-300 stroke-none" />
    </>
  ),
};

export function AssetPictogram({
  id,
  className,
  size = 48,
}: {
  id: AssetTypeId;
  className?: string;
  size?: number;
}) {
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className={cn("text-white", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {PATHS[id]}
    </svg>
  );
}