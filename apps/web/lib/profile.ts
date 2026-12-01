import type { User } from "@supabase/supabase-js";

export const PROFILE_KINDS = [
  { id: "particular", label: "Inversor particular" },
  { id: "profesional", label: "Inversor profesional" },
  { id: "agencia", label: "Agencia o intermediario" },
  { id: "fondo", label: "Fondo o family office" },
] as const;

export type ProfileKind = (typeof PROFILE_KINDS)[number]["id"];

export type Profile = {
  fullName: string;
  phone: string;
  company: string;
  taxId: string;
  city: string;
  kind: ProfileKind;
  avatarUrl: string | null;
};

export type ViewPref = "grid" | "list" | "map";
export type SortPref =
  | "score_desc"
  | "discount_desc"
  | "roi_desc"
  | "price_asc"
  | "price_desc"
  | "sqm_desc"
  | "newest"
  | "price_sqm_asc";

export type Prefs = {
  defaultView: ViewPref;
  defaultSort: SortPref;
  minRoi: number;
  minDiscount: number;
  maxPrice: number;
  maxAgeDays: number;
  notifyOpportunities: boolean;
  notifyProduct: boolean;
};

export const DEFAULT_PREFS: Prefs = {
  defaultView: "grid",
  defaultSort: "score_desc",
  minRoi: 0,
  minDiscount: 0,
  maxPrice: 2_000_000,
  maxAgeDays: 14,
  notifyOpportunities: true,
  notifyProduct: false,
};

type Meta = Record<string, unknown> | undefined;

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

export function profileFromUser(user: Pick<User, "user_metadata"> | null): Profile {
  const m = (user?.user_metadata ?? {}) as Meta;
  const kind = PROFILE_KINDS.some((k) => k.id === m?.profile_kind) ? (m?.profile_kind as ProfileKind) : "particular";
  const avatar = str(m?.avatar_url) || str(m?.picture) || null;
  return {
    fullName: str(m?.full_name) || str(m?.name),
    phone: str(m?.phone_number),
    company: str(m?.company),
    taxId: str(m?.tax_id),
    city: str(m?.city),
    kind,
    avatarUrl: avatar,
  };
}

export function prefsFromUser(user: Pick<User, "user_metadata"> | null): Prefs {
  const raw = ((user?.user_metadata ?? {}) as Meta)?.prefs;
  const p = (raw && typeof raw === "object" ? raw : {}) as Partial<Prefs>;
  return { ...DEFAULT_PREFS, ...p };
}

export function initialsOf(name: string, email: string | null): string {
  const base = name.trim() || (email ?? "").split("@")[0] || "?";
  const parts = base.split(/[\s._-]+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0]![0]! + parts[1]![0]! : base.slice(0, 2);
  return letters.toUpperCase();
}
