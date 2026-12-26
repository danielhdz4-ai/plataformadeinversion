"use client";

import Link from "next/link";
import { useSession } from "@/lib/ui/use-session";

/** Solo visible para correo admin: la consola vive en /admin, no en /app. */
export function AdminConsoleLink() {
  const { loading, isAdmin } = useSession();
  if (loading || !isAdmin) return null;
  return (
    <Link
      href="/admin"
      className="hidden rounded-md border border-lime/35 bg-lime/10 px-2.5 py-1.5 text-[11px] font-semibold text-lime transition hover:bg-lime/20 sm:inline-block"
    >
      Consola admin
    </Link>
  );
}