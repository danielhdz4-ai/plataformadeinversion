type Slot<T> = { value: T; at: number };

/** Último valor bueno en memoria (stale-while-revalidate en proceso). */
export function createMemoryStaleCache<T>() {
  let slot: Slot<T> | null = null;
  return {
    get(): T | null {
      return slot?.value ?? null;
    },
    set(value: T) {
      slot = { value, at: Date.now() };
    },
    meta(): { at: number } | null {
      return slot ? { at: slot.at } : null;
    },
  };
}