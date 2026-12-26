import { NextResponse } from "next/server";
import type { ClientFilter } from "@/lib/admin/client-segments";
import { loadClientDirectory } from "@/lib/admin/load-client-directory";
import { requireAdminUser } from "@/lib/admin/require-admin";

const FILTERS: ClientFilter[] = [
  "all",
  "active",
  "inactive",
  "paid",
  "not_paid",
  "churned",
  "free_used",
];

function parseFilter(raw: string | null): ClientFilter {
  if (raw && FILTERS.includes(raw as ClientFilter)) return raw as ClientFilter;
  return "all";
}

export async function GET(req: Request) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const filter = parseFilter(searchParams.get("filter"));

  try {
    const { summary, clients, generatedAt } = await loadClientDirectory(filter);
    return NextResponse.json({
      summary,
      clients: clients.map((c) => ({
        id: c.id,
        email: c.email,
        fullName: c.fullName,
        createdAt: c.createdAt,
        emailConfirmed: c.emailConfirmed,
        lastSignInAt: c.lastSignInAt,
        subscription: c.subscription,
        activity: c.activity,
        flags: {
          paidStripe: c.paidStripe,
          complimentaryPlus: c.complimentaryPlus,
          active: c.active,
          inactive: c.inactive,
          churned: c.churned,
          freePlanUsed: c.freePlanUsed,
        },
      })),
      filter,
      generatedAt,
      activeWindowDays: 30,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Error al cargar clientes";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}