"use client";

import { useSyncExternalStore } from "react";

// Service categories can grow in Supabase. Each catalogue integration supplies its
// service slug. The API currently resolves food and rental catalogue entries;
// custom/future services are selected on the quote form.
export type UnifiedBasketItem = {
  kind: "food" | "rental";
  id: string;
  name: string;
  category: string;
  quantity: number;
  serviceSlug?: string;
  unitPrice?: number | null;
  slug?: string;
  imagePath?: string | null;
};

export const MAX_BASKET_QUANTITY = 10000;
const KEY = "kers-unified-enquiry-v1"; // reuse installed basket; don't lose rental selections
const LEGACY_KEY = "kers-order-basket-v1";
const MIGRATED_KEY = "kers-legacy-food-migrated-v2";
const EVENT = "kers-unified-basket-change";
const EMPTY = "[]";

function getRaw(): string {
  if (typeof window === "undefined") return EMPTY;
  try { return window.localStorage.getItem(KEY) ?? EMPTY; }
  catch { return EMPTY; }
}
function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => { window.removeEventListener(EVENT, callback); window.removeEventListener("storage", callback); };
}
function parse(raw: string): UnifiedBasketItem[] {
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter((v): v is UnifiedBasketItem =>
      !!v && typeof v === "object" && (v.kind === "food" || v.kind === "rental") &&
      typeof v.id === "string" && typeof v.name === "string" &&
      typeof v.category === "string" && Number.isSafeInteger(v.quantity) &&
      v.quantity >= 1 && v.quantity <= MAX_BASKET_QUANTITY
    );
  } catch { return []; }
}
function save(items: UnifiedBasketItem[]) {
  window.localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(EVENT));
}
export function useUnifiedBasket(): UnifiedBasketItem[] {
  const raw = useSyncExternalStore(subscribe, getRaw, () => EMPTY);
  return parse(raw);
}
export function useUnifiedBasketCount(): number {
  return useUnifiedBasket().reduce((n, item) => n + item.quantity, 0);
}
export function addToUnifiedBasket(item: Omit<UnifiedBasketItem, "quantity">, quantity = 1) {
  if (!Number.isFinite(quantity) || quantity < 1) return;
  const count = Math.min(MAX_BASKET_QUANTITY, Math.trunc(quantity));
  const items = parse(getRaw());
  const index = items.findIndex(x => x.kind === item.kind && x.id === item.id);
  if (index >= 0) {
    items[index] = { ...items[index], ...item, quantity: Math.min(MAX_BASKET_QUANTITY, items[index].quantity + count) };
  } else items.push({ ...item, quantity: count });
  save(items);
}
export function setUnifiedQuantity(kind: UnifiedBasketItem["kind"], id: string, quantity: number) {
  if (!Number.isFinite(quantity)) return;
  const count = Math.max(1, Math.min(MAX_BASKET_QUANTITY, Math.trunc(quantity)));
  save(parse(getRaw()).map(x => x.kind === kind && x.id === id ? { ...x, quantity: count } : x));
}
export function removeUnifiedItem(kind: UnifiedBasketItem["kind"], id: string) {
  save(parse(getRaw()).filter(x => !(x.kind === kind && x.id === id)));
}
export function clearUnifiedBasket() { save([]); }

// Runs in the browser after mounting. Preserves already-added unified items.
// A marker prevents cleared/removed old items from reappearing on future visits.
export function migrateLegacyFoodBasket() {
  if (typeof window === "undefined") return;
  try {
    if (window.localStorage.getItem(MIGRATED_KEY)) return;
    const raw = window.localStorage.getItem(LEGACY_KEY);
    const legacy: unknown = raw ? JSON.parse(raw) : [];
    const current = parse(getRaw());
    if (Array.isArray(legacy)) {
      for (const v of legacy) {
        if (!v || typeof v !== "object" || typeof v.id !== "string" ||
          typeof v.name !== "string" || !Number.isInteger(v.quantity) || v.quantity < 1) continue;
        const idx = current.findIndex(x => x.kind === "food" && x.id === v.id);
        const metadata = { kind: "food" as const, id: v.id as string, name: v.name as string,
          category: "Food & Pastries", serviceSlug: "food-pastries",
          unitPrice: typeof v.price === "number" && Number.isFinite(v.price) ? v.price : null,
          slug: typeof v.slug === "string" ? v.slug : undefined,
          imagePath: typeof v.imagePath === "string" ? v.imagePath : null };
        if (idx === -1) current.push({ ...metadata, quantity: Math.min(v.quantity, MAX_BASKET_QUANTITY) });
        else current[idx] = { ...metadata, ...current[idx] };
      }
    }
    save(current);
    window.localStorage.setItem(MIGRATED_KEY, "1");
  } catch (error) { console.error("Could not migrate old food basket", error); }
}
