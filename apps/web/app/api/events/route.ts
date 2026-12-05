import { createPublicClient } from "@/lib/supabase/public";
import { NextRequest, NextResponse } from "next/server";

const ALLOWED = new Set([
  "landing_cta_click",
  "signup_started",
  "signup_completed",
  "first_listing_viewed",
  "upgrade_clicked",
]);

export async function POST(req: NextRequest) {
  let body: { name?: string; path?: string; props?: Record<string, unknown> };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const name = body.name?.trim();
  if (!name || !ALLOWED.has(name)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const supabase = createPublicClient();
  if (!supabase) return NextResponse.json({ ok: true, skipped: true });
  const { error } = await supabase.from("landing_events").insert({
    name,
    path: body.path?.slice(0, 500) ?? null,
    props: body.props ?? {},
  });
  if (error) return NextResponse.json({ ok: false }, { status: 500 });
  return NextResponse.json({ ok: true });
}