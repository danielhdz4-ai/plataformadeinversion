import { isAdminEmail } from "@/lib/admin";
import { hasComplimentaryPlus } from "@/lib/plus-grants";
import type { PlanId } from "@/lib/plans";

/** Días sin inicio de sesión para considerar «inactivo». */
export const CLIENT_ACTIVE_DAYS = 30;

export type SubscriptionSnapshot = {
  plan: PlanId | string;
  status: string;
  provider: string | null;
  provider_subscription_id: string | null;
  cancel_at_period_end: boolean;
  current_period_end: string | null;
};

export type ClientActivity = {
  scanCount: number;
  savedCount: number;
  lastScanAt: string | null;
};

export type ClientRow = {
  id: string;
  email: string;
  fullName: string;
  createdAt: string;
  emailConfirmed: boolean;
  lastSignInAt: string | null;
  subscription: SubscriptionSnapshot;
  activity: ClientActivity;
  isStaff: boolean;
  paidStripe: boolean;
  complimentaryPlus: boolean;
  active: boolean;
  inactive: boolean;
  freePlanUsed: boolean;
  churned: boolean;
};

export type ClientSummary = {
  totalRegistered: number;
  active: number;
  inactive: number;
  paidStripe: number;
  notPaidStripe: number;
  churned: number;
  freePlanUsed: number;
  complimentaryPlus: number;
  staffExcluded: number;
};

export type ClientFilter =
  | "all"
  | "active"
  | "inactive"
  | "paid"
  | "not_paid"
  | "churned"
  | "free_used";

function daysAgoMs(days: number) {
  return Date.now() - days * 24 * 60 * 60 * 1000;
}

export function isPaidStripeSubscription(sub: SubscriptionSnapshot): boolean {
  if (sub.provider !== "stripe") return false;
  const status = sub.status;
  const activeStatus = status === "active" || status === "trialing" || status === "past_due";
  const plan = sub.plan;
  return activeStatus && (plan === "starter" || plan === "plus");
}

export function hasStripeBillingHistory(sub: SubscriptionSnapshot): boolean {
  return sub.provider === "stripe" || Boolean(sub.provider_subscription_id);
}

export function isChurnedClient(sub: SubscriptionSnapshot): boolean {
  if (!hasStripeBillingHistory(sub)) return false;
  if (isPaidStripeSubscription(sub)) return false;
  return sub.status === "canceled" || sub.plan === "free" || sub.cancel_at_period_end;
}

export function isActiveClient(lastSignInAt: string | null, now = Date.now()): boolean {
  if (!lastSignInAt) return false;
  return new Date(lastSignInAt).getTime() >= daysAgoMs(CLIENT_ACTIVE_DAYS);
}

export function usedFreePlan(
  paidStripe: boolean,
  complimentaryPlus: boolean,
  activity: ClientActivity,
  lastSignInAt: string | null
): boolean {
  if (paidStripe || complimentaryPlus) return false;
  if (activity.scanCount > 0 || activity.savedCount > 0) return true;
  return Boolean(lastSignInAt);
}

export function buildClientRow(input: {
  id: string;
  email: string;
  fullName: string;
  createdAt: string;
  emailConfirmed: boolean;
  lastSignInAt: string | null;
  subscription: SubscriptionSnapshot;
  activity: ClientActivity;
}): ClientRow {
  const email = input.email.trim().toLowerCase();
  const isStaff = isAdminEmail(email);
  const complimentaryPlus = hasComplimentaryPlus(email);
  const paidStripe = isPaidStripeSubscription(input.subscription);
  const active = input.emailConfirmed && isActiveClient(input.lastSignInAt);
  const inactive = input.emailConfirmed && !active;
  const churned = isChurnedClient(input.subscription);
  const freePlanUsed = usedFreePlan(paidStripe, complimentaryPlus, input.activity, input.lastSignInAt);

  return {
    ...input,
    email,
    isStaff,
    complimentaryPlus,
    paidStripe,
    active,
    inactive,
    churned,
    freePlanUsed,
  };
}

export function summarizeClients(rows: ClientRow[]): ClientSummary {
  const clients = rows.filter((r) => !r.isStaff);
  return {
    totalRegistered: clients.length,
    active: clients.filter((r) => r.active).length,
    inactive: clients.filter((r) => r.inactive).length,
    paidStripe: clients.filter((r) => r.paidStripe).length,
    notPaidStripe: clients.filter((r) => !r.paidStripe && !r.complimentaryPlus).length,
    churned: clients.filter((r) => r.churned).length,
    freePlanUsed: clients.filter((r) => r.freePlanUsed).length,
    complimentaryPlus: clients.filter((r) => r.complimentaryPlus).length,
    staffExcluded: rows.filter((r) => r.isStaff).length,
  };
}

export function filterClients(rows: ClientRow[], filter: ClientFilter): ClientRow[] {
  const clients = rows.filter((r) => !r.isStaff);
  switch (filter) {
    case "active":
      return clients.filter((r) => r.active);
    case "inactive":
      return clients.filter((r) => r.inactive);
    case "paid":
      return clients.filter((r) => r.paidStripe);
    case "not_paid":
      return clients.filter((r) => !r.paidStripe && !r.complimentaryPlus);
    case "churned":
      return clients.filter((r) => r.churned);
    case "free_used":
      return clients.filter((r) => r.freePlanUsed);
    default:
      return clients;
  }
}