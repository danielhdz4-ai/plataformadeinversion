import { NextResponse } from "next/server";
import { clientRateLimitKey, rateLimit } from "@/lib/api/rate-limit";
import { notifyInvestorLead } from "@/lib/leads/notify";
import { investorLeadBody } from "@/lib/leads/schemas";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: Request) {
  const key = clientRateLimitKey(req);
  const rl = rateLimit(`investor-lead:${key}`, { limit: 8, windowMs: 3_600_000 });
  if (!rl.ok) {
    return NextResponse.json({ error: "Demasiados envíos. Inténtalo más tarde." }, { status: 429 });
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = investorLeadBody.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Revisa los campos del formulario." }, { status: 400 });
  }
  const b = parsed.data;
  if (b.website) {
    return NextResponse.json({ ok: true });
  }

  const admin = createAdminClient();
  const row = {
    asset_types: b.assetTypes,
    zone: b.zone.trim(),
    ticket_min: b.ticketMin ?? null,
    ticket_max: b.ticketMax ?? null,
    yield_target: b.yieldTarget?.trim() || null,
    profile_type: b.profileType ?? null,
    name: b.name.trim(),
    email: b.email.trim().toLowerCase(),
    phone: b.phone?.trim() || null,
    consent_privacy: true,
    source_page: b.sourcePage ?? null,
  };

  const { error } = await admin.from("investor_leads").insert(row);
  if (error) {
    console.error("investor_leads insert", error);
    return NextResponse.json({ error: "No se pudo guardar." }, { status: 503 });
  }

  await notifyInvestorLead(row, row.email).catch((err) => {
    console.error("investor_leads email", err);
  });

  return NextResponse.json({ ok: true });
}