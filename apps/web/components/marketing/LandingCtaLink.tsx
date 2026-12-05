"use client";

import Link from "next/link";
import { trackLandingEvent } from "@/lib/marketing/track-landing-event";

export function LandingCtaLink({
  href,
  label,
  event,
  placement,
}: {
  href: string;
  label: string;
  event: string;
  placement: string;
}) {
  return (
    <Link
      href={href}
      onClick={() => trackLandingEvent(event, { placement, href })}
      className="inline-flex items-center justify-center rounded-btn bg-lime-300 px-6 py-3 text-sm font-semibold text-ink-950 transition hover:bg-lime-200"
    >
      {label}
    </Link>
  );
}