import { loadChollosZoneFeed } from "@/lib/chollos/chollos-feed.server";
import {
  CHOLLOS_PRICE_MAX_CEILING,
  CHOLLOS_PRICE_MAX_DEFAULT,
  CHOLLOS_PRICE_MIN_DEFAULT,
  type CholloStrategy,
} from "@/lib/chollos/chollos-qualify";
import { radiusFromBbox } from "@/lib/map/cp-zone-stock";
import {
  geocodeSpainQuery,
  normalizeSpanishPostalCode,
  reverseGeocodeSpain,
} from "@/lib/map/geocode-spain";
import {
  dbErrorFromUnknown,
  isLikelyUnreachable,
  publicDbError,
  unreachableSupabasePayload,
} from "@/lib/ops/db-api-errors";
import { probeSupabase } from "@/lib/ops/verify-supabase";
import {
  applyShowcaseLimit,
  entitlementsFor,
  redactSourceUrl,
} from "@/lib/platform/entitlements";
import { getRequestPlanContext } from "@/lib/platform/plan-context";
import { getCatalogDb, requireAppUser } from "@/lib/supabase/request-client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

async function resolveCp(lat: number, lng: number, cpHint?: string): Promise<string> {
  const normalized = cpHint ? normalizeSpanishPostalCode(cpHint.replace(/\D/g, "").slice(0, 5)) : null;
  if (normalized) return normalized;
  const rev = await reverseGeocodeSpain(lat, lng);
  const fromRev = rev?.label.match(/\b(\d{5})\b/)?.[1];
  if (fromRev) return fromRev;
  const hits = await geocodeSpainQuery(`${lat.toFixed(5)},${lng.toFixed(5)}`);
  const pc = hits[0]?.label.match(/\b(\d{5})\b/)?.[1];
  if (pc) return pc;
  throw new Error("No se pudo resolver código postal para esta zona");
}

const bodySchema = z.object({
  lat: z.number(),
  lng: z.number(),
  cp: z.string().min(5).max(5).optional(),
  radiusM: z.number().optional(),
  limit: z.number().optional(),
  offset: z.number().optional(),
  maxAgeDays: z.number().optional(),
  priceMin: z.number().optional(),
  priceMax: z.number().optional(),
  strategy: z.enum(["any", "rent", "flip"]).optional(),
  label: z.string().optional(),
  cpBbox: z.tuple([z.number(), z.number(), z.number(), z.number()]).nullable().optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireAppUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error, code: "AUTH" }, { status: auth.status });
  }

  let parsed: z.infer<typeof bodySchema>;
  try {
    parsed = bodySchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid body", code: "VALIDATION" }, { status: 400 });
  }

  let cp: string;
  try {
    cp = await resolveCp(parsed.lat, parsed.lng, parsed.cp);
  } catch {
    return NextResponse.json({ error: "No se pudo resolver el CP de la zona", code: "VALIDATION" }, { status: 400 });
  }
  const radiusM =
    parsed.radiusM ??
    (parsed.cpBbox ? radiusFromBbox(parsed.cpBbox, 6500) : 8000);
  const limit = Math.min(100, Math.max(12, parsed.limit ?? 100));
  const priceMin = parsed.priceMin ?? CHOLLOS_PRICE_MIN_DEFAULT;
  const priceMax = Math.min(
    CHOLLOS_PRICE_MAX_CEILING,
    parsed.priceMax ?? CHOLLOS_PRICE_MAX_DEFAULT
  );
  const strategy: CholloStrategy = parsed.strategy ?? "any";

  const supabase = getCatalogDb();

  try {
    const { planId, user, isAdmin } = await getRequestPlanContext();
    const ent = entitlementsFor(isAdmin ? "plus" : planId, { loggedIn: Boolean(user) });

    const zone = await loadChollosZoneFeed(supabase, {
      lat: parsed.lat,
      lng: parsed.lng,
      cp,
      radiusM,
      limit,
      offset: parsed.offset ?? 0,
      maxAgeDays: parsed.maxAgeDays ?? 45,
      priceMin,
      priceMax,
      strategy,
    });

    const redacted = zone.items.map((i) => redactSourceUrl(i, ent));
    const { items: slice, totalHidden } = applyShowcaseLimit(redacted, ent);

    return NextResponse.json({
      items: slice,
      totalQualified: zone.totalInZone,
      totalInZone: zone.totalInZone,
      hasMore: zone.hasMore,
      nextOffset: zone.nextOffset,
      radiusM: zone.radiusM,
      cp: parsed.cp ?? null,
      label: parsed.label ?? null,
      hiddenByPlan: totalHidden,
      source: "zone",
    });
  } catch (e) {
    const message = dbErrorFromUnknown(e);
    if (isLikelyUnreachable(message)) {
      const probe = await probeSupabase();
      return NextResponse.json(unreachableSupabasePayload(probe), { status: 503 });
    }
    return NextResponse.json(
      { error: publicDbError("api/chollos/zone", message), code: "DB" },
      { status: 500 }
    );
  }
}