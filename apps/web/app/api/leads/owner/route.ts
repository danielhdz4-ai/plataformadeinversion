import { NextResponse } from "next/server";
import { clientRateLimitKey, rateLimit } from "@/lib/api/rate-limit";
import { notifyOwnerLead } from "@/lib/leads/notify";
import { ownerLeadBody } from "@/lib/leads/schemas";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: Request) {
  const key = clientRateLimitKey(req);
  const rl = rateLimit(`owner-lead:${key}`, { limit: 8, windowMs: 3_600_000 });
  if (!rl.ok) {
    return NextResponse.json({ error: "Demasiados envíos. Inténtalo más tarde." }, { status: 429 });
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = ownerLeadBody.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Revisa los campos del formulario." }, { status: 400 });
  }
  const b = parsed.data;
  if (b.website) {
    return NextResponse.json({ ok: true });
  }

  const admin = createAdminClient();
  const row = {
    asset_type: b.assetType,
    municipality: b.municipality.trim(),
    postal_code: b.postalCode?.trim() || null,
    neighborhood: b.neighborhood?.trim() || null,
    surface_m2: b.surfaceM2 ?? null,
    condition: b.condition?.trim() || null,
    occupancy: b.occupancy,
    expected_price: b.expectedPrice ?? null,
    urgency: b.urgency ?? null,
    cadastral_ref: b.cadastralRef?.trim() || null,
    description: b.description?.trim() || null,
    name: b.name.trim(),
    email: b.email.trim().toLowerCase(),
    phone: b.phone?.trim() || null,
    consent_privacy: true,
    consent_teaser: b.consentTeaser === true,
    source_page: b.sourcePage ?? null,
    utm: b.utm ?? null,
  };

  const { data, error } = await admin.from("owner_leads").insert(row).select("id").single();
  if (error) {
    console.error("owner_leads insert", error);
    return NextResponse.json({ error: "No se pudo guardar la solicitud." }, { status: 503 });
  }

  const mail = await notifyOwnerLead(row, row.email).catch((err) => {
    console.error("owner_leads email", err);
    return null;
  });
  if (mail && (!mail.toOps?.ok || !mail.toUser?.ok)) {
    console.error("owner_leads resend", {
      toUser: mail.toUser?.ok === false ? mail.toUser : undefined,
      toOps: mail.toOps?.ok === false ? mail.toOps : undefined,
    });
  }

  return NextResponse.json({ ok: true, id: data.id });
}