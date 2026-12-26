import {
  buildClientRow,
  filterClients,
  summarizeClients,
  type ClientFilter,
  type ClientRow,
  type SubscriptionSnapshot,
} from "@/lib/admin/client-segments";
import { createAdminClient } from "@/lib/supabase/admin";
import type { User } from "@supabase/supabase-js";

type SubRow = {
  user_id: string;
  plan: string;
  status: string;
  provider: string | null;
  provider_subscription_id: string | null;
  cancel_at_period_end: boolean;
  current_period_end: string | null;
};


async function listAllAuthUsers(admin: ReturnType<typeof createAdminClient>): Promise<User[]> {
  const users: User[] = [];
  let page = 1;
  const perPage = 500;
  for (;;) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) throw new Error(error.message);
    const batch = data.users ?? [];
    users.push(...batch);
    if (batch.length < perPage) break;
    page += 1;
    if (page > 200) break;
  }
  return users;
}

function defaultSubscription(): SubscriptionSnapshot {
  return {
    plan: "free",
    status: "active",
    provider: null,
    provider_subscription_id: null,
    cancel_at_period_end: false,
    current_period_end: null,
  };
}

export async function loadClientDirectory(filter: ClientFilter = "all"): Promise<{
  summary: ReturnType<typeof summarizeClients>;
  clients: ClientRow[];
  generatedAt: string;
}> {
  const admin = createAdminClient();

  const [users, subsRes, scanRes, savedRes] = await Promise.all([
    listAllAuthUsers(admin),
    admin
      .from("subscriptions")
      .select(
        "user_id, plan, status, provider, provider_subscription_id, cancel_at_period_end, current_period_end"
      ),
    admin.from("scans").select("user_id, created_at"),
    admin.from("saved_deals").select("user_id"),
  ]);

  if (subsRes.error) throw new Error(subsRes.error.message);

  const subByUser = new Map<string, SubscriptionSnapshot>();
  for (const row of (subsRes.data ?? []) as SubRow[]) {
    subByUser.set(row.user_id, {
      plan: row.plan,
      status: row.status,
      provider: row.provider,
      provider_subscription_id: row.provider_subscription_id,
      cancel_at_period_end: row.cancel_at_period_end,
      current_period_end: row.current_period_end,
    });
  }

  const activityByUser = new Map<string, { scanCount: number; savedCount: number; lastScanAt: string | null }>();

  if (scanRes.error) throw new Error(scanRes.error.message);
  for (const s of scanRes.data ?? []) {
    const uid = s.user_id as string;
    const prev = activityByUser.get(uid) ?? { scanCount: 0, savedCount: 0, lastScanAt: null };
    prev.scanCount += 1;
    const created = s.created_at as string;
    if (!prev.lastScanAt || created > prev.lastScanAt) prev.lastScanAt = created;
    activityByUser.set(uid, prev);
  }

  for (const row of savedRes.data ?? []) {
    const uid = row.user_id as string;
    const prev = activityByUser.get(uid) ?? { scanCount: 0, savedCount: 0, lastScanAt: null };
    prev.savedCount += 1;
    activityByUser.set(uid, prev);
  }

  const rows = users.map((u) => {
    const email = u.email ?? "";
    const activity = activityByUser.get(u.id) ?? { scanCount: 0, savedCount: 0, lastScanAt: null };
    return buildClientRow({
      id: u.id,
      email,
      fullName: (u.user_metadata?.full_name as string | undefined)?.trim() ?? "",
      createdAt: u.created_at ?? new Date().toISOString(),
      emailConfirmed: Boolean(u.email_confirmed_at),
      lastSignInAt: u.last_sign_in_at ?? null,
      subscription: subByUser.get(u.id) ?? defaultSubscription(),
      activity: {
        scanCount: activity.scanCount,
        savedCount: activity.savedCount,
        lastScanAt: activity.lastScanAt,
      },
    });
  });

  rows.sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));

  const summary = summarizeClients(rows);
  const clients = filterClients(rows, filter);

  return { summary, clients, generatedAt: new Date().toISOString() };
}