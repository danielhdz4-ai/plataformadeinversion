import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/admin/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { absoluteUrl } from "@/lib/seo";
import { randomBytes } from "crypto";

export async function POST(req: Request) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const body = (await req.json()) as { ownerLeadId: string; ttlDays?: number };
  if (!body.ownerLeadId) {
    return NextResponse.json({ error: "ownerLeadId required" }, { status: 400 });
  }
  const admin = createAdminClient();
  const { data: lead, error: leadErr } = await admin.from("owner_leads").select("*").eq("id", body.ownerLeadId).single();
  if (leadErr || !lead) {
    return NextResponse.json({ error: "Lead no encontrado" }, { status: 404 });
  }
  if (!lead.consent_teaser) {
    return NextResponse.json({ error: "El propietario no autorizó ficha anonimizada" }, { status: 400 });
  }
  const token = randomBytes(24).toString("hex");
  const ttl = Math.min(90, Math.max(1, body.ttlDays ?? 14));
  const expires = new Date(Date.now() + ttl * 86400_000).toISOString();
  const { error } = await admin.from("lead_teaser_tokens").insert({
    owner_lead_id: lead.id,
    token,
    expires_at: expires,
  });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  const url = absoluteUrl(`/vender/ficha/${token}`);
  return NextResponse.json({ ok: true, url, token, expires_at: expires });
}