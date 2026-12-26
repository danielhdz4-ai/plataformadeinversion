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

type AuthSnapshotRow = {
  user_id: string;
  email: string | null;
  full_name: string | null;
  created_at: string;
  email_confirmed_at: string | null;
  last_sign_in_at: string | null;
};

type ScanStatsRow = {
  user_id: string;
  scan_count: number;
  last_scan_at: string | null;
};

async function listAuthUsersViaRpc(admin: ReturnType<typeof createAdminClient>): Promise<User[] | null> {
  const { data, error } = await admin.rpc("admin_auth_users_snapshot");
  if (error) {
    if (/function.*does not exist|42883/i.test(error.message)) return null;
    throw new Error(error.message);
  }
  return (data as AuthSnapshotRow[]).map(
    (row) =>
      ({
        id: row.user_id,
        email: row.email ?? undefined,
        created_at: row.created_at,
        email_confirmed_at: row.email_confirmed_at ?? undefined,
        last_sign_in_at: row.last_sign_in_at ?? undefined,
        user_metadata: { full_name: row.full_name ?? "" },
      }) as User
  );
}

async function listAuthUsersViaGoTrue(admin: ReturnType<typeof createAdminClient>): Promise<User[]> {
  const users: User[] = [];
  let page = 1;
  const perPage = 100;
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

async function listAllAuthUsers(admin: ReturnType<typeof createAdminClient>): Promise<User[]> {
  const fromRpc = await listAuthUsersViaRpc(admin);
  if (fromRpc) return fromRpc;
  return listAuthUsersViaGoTrue(admin);
}

async function loadScanStats(
  admin: ReturnType<typeof createAdminClient>
): Promise<Map<string, { scanCount: number; lastScanAt: string | null }>> {
  const map = new Map<string, { scanCount: number; lastScanAt: string | null }>();
  const { data, error } = await admin.rpc("admin_user_scan_stats");
  if (!error && data) {
    for (const row of data as ScanStatsRow[]) {
      map.set(row.user_id, {
        scanCount: Number(row.scan_count) || 0,
        lastScanAt: row.last_scan_at,
      });
    }
    return map;
  }

  const { data: scans, error: scanErr } = await admin.from("scans").select("user_id, created_at");
  if (scanErr) throw new Error(scanErr.message);
  for (const s of scans ?? []) {
    const uid = s.user_id as string;
    const prev = map.get(uid) ?? { scanCount: 0, lastScanAt: null };
    prev.scanCount += 1;
    const created = s.created_at as string;
    if (!prev.lastScanAt || created > prev.lastScanAt) prev.lastScanAt = created;
    map.set(uid, prev);
  }
  return map;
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

  const [users, subsRes, scanStats, savedRes] = await Promise.all([
    listAllAuthUsers(admin),
    admin
      .from("subscriptions")
      .select(
        "user_id, plan, status, provider, provider_subscription_id, cancel_at_period_end, current_period_end"
      ),
    loadScanStats(admin),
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

  for (const [uid, stats] of scanStats) {
    activityByUser.set(uid, { scanCount: stats.scanCount, savedCount: 0, lastScanAt: stats.lastScanAt });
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