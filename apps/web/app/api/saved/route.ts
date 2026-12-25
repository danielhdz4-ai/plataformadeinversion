import { loadSavedDealsForUser } from "@/lib/api/saved-listings.server";
import { publicDbError } from "@/lib/ops/db-api-errors";
import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const items = await loadSavedDealsForUser(user.id);
    return NextResponse.json({ items });
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown";
    return NextResponse.json({ error: publicDbError("api/saved GET", message) }, { status: 500 });
  }
}

const postSchema = z.object({ listingId: z.string().uuid() });

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = postSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Solicitud no válida." }, { status: 400 });
  }

  const { error } = await supabase.from("saved_deals").insert({
    user_id: user.id,
    listing_id: parsed.data.listingId,
  });

  if (error) {
    if (error.code === "23505") return NextResponse.json({ ok: true, saved: true });
    return NextResponse.json(
      { error: publicDbError("api/saved POST", error.message, { userMessage: "No se pudo guardar la vivienda." }) },
      { status: 500 }
    );
  }
  return NextResponse.json({ ok: true, saved: true });
}

export async function DELETE(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const listingId = req.nextUrl.searchParams.get("listingId");
  const parsed = postSchema.safeParse({ listingId });
  if (!parsed.success) {
    return NextResponse.json({ error: "listingId required" }, { status: 400 });
  }

  const { error } = await supabase
    .from("saved_deals")
    .delete()
    .eq("user_id", user.id)
    .eq("listing_id", parsed.data.listingId);

  if (error) {
    return NextResponse.json(
      { error: publicDbError("api/saved DELETE", error.message, { userMessage: "No se pudo quitar la vivienda de guardados." }) },
      { status: 500 }
    );
  }
  return NextResponse.json({ ok: true, saved: false });
}
