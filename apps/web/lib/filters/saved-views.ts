import type { ListingSort } from "@/components/filters/ListingFiltersPanel";
import type { ScanRunFilters } from "@/lib/scan/bedroom-filter";

export type SavedView = {
  id: string;
  name: string;
  filters: ScanRunFilters;
  sort: ListingSort;
  view: "grid" | "list" | "map";
  createdAt: number;
};

const KEY = "ri-saved-views-v1";
const MAX = 20;

export function loadSavedViews(): SavedView[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "[]") as SavedView[];
    return Array.isArray(raw) ? raw.filter((v) => v && typeof v.id === "string" && typeof v.name === "string") : [];
  } catch {
    return [];
  }
}

function persist(list: SavedView[]) {
  window.localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
}

export function addSavedView(input: Omit<SavedView, "id" | "createdAt">): SavedView[] {
  const view: SavedView = { ...input, id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, createdAt: Date.now() };
  const list = [view, ...loadSavedViews().filter((v) => v.name.toLowerCase() !== input.name.toLowerCase())];
  persist(list);
  return list.slice(0, MAX);
}

export function removeSavedView(id: string): SavedView[] {
  const list = loadSavedViews().filter((v) => v.id !== id);
  persist(list);
  return list;
}
