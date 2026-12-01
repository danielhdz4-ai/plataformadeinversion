import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/admin/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const admin = createAdminClient();
  const [owners, investors] = await Promise.all([
    admin.from("owner_leads").select("*").order("created_at", { ascending: false }).limit(200),
    admin.from("investor_leads").select("*").order("created_at", { ascending: false }).limit(200),
  ]);
  return NextResponse.json({
    owners: owners.data ?? [],
    investors: investors.data ?? [],
  });
}

export async function PATCH(req: Request) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const body = (await req.json()) as {
    kind: "owner" | "investor";
    id: string;
    status?: string;
    admin_notes?: string;
    next_contact_at?: string | null;
  };
  const admin = createAdminClient();
  const table = body.kind === "owner" ? "owner_leads" : "investor_leads";
  const patch: Record<string, unknown> = {};
  if (body.status) patch.status = body.status;
  if (body.admin_notes !== undefined) patch.admin_notes = body.admin_notes;
  if (body.next_contact_at !== undefined) patch.next_contact_at = body.next_contact_at;
  const { error } = await admin.from(table).update(patch).eq("id", body.id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}