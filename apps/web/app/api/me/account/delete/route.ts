import { requireAppUser } from "@/lib/supabase/request-client";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

/** Elimina la cuenta y datos asociados (irreversible). */
export async function POST(req: Request) {
  const auth = await requireAppUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = (await req.json()) as { confirm?: string };
  if (body.confirm !== "ELIMINAR") {
    return NextResponse.json({ error: "Escribe ELIMINAR para confirmar." }, { status: 400 });
  }

  const admin = createAdminClient();
  const userId = auth.user.id;

  await admin.from("subscriptions").delete().eq("user_id", userId);
  await admin.from("alert_subscriptions").delete().eq("user_id", userId);
  await admin.from("saved_deals").delete().eq("user_id", userId);
  await admin.from("scans").delete().eq("user_id", userId);

  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 503 });
  }

  return NextResponse.json({ ok: true });
}