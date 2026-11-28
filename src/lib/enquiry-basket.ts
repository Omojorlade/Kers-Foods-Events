"use client";

import { useSyncExternalStore } from "react";

export type EnquiryItem = {
  kind: "rental" | "food";
  id: string;
  name: string;
  category: string;
  quantity: number;
};

const STORAGE_KEY = "kers-unified-enquiry-v1";
const CHANGE_EVENT = "kers-enquiry-updated";
const EMPTY = "[]";

function browserSnapshot(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? EMPTY;
  } catch {
    return EMPTY;
  }
}

function subscribe(listener: () => void) {
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

function decode(value: string): EnquiryItem[] {
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is EnquiryItem =>
      x !== null && typeof x === "object" &&
      (x.kind === "rental" || x.kind === "food") &&
      typeof x.id === "string" && typeof x.name === "string" &&
      typeof x.category === "string" &&
      Number.isSafeInteger(x.quantity) && x.quantity > 0 && x.quantity <= 100000
    );
  } catch { return []; }
}

function save(items: EnquiryItem[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    throw new Error("Your browser could not save the enquiry basket.");
  }
}

export function useEnquiryBasket(): EnquiryItem[] {
  const snapshot = useSyncExternalStore(subscribe, browserSnapshot, () => EMPTY);
  return decode(snapshot);
}

export function addEnquiryItem(item: Omit<EnquiryItem, "quantity">, quantity = 1) {
  const qty = Math.max(1, Math.min(100000, Math.trunc(quantity)));
  const items = decode(browserSnapshot());
  const existing = items.find(x => x.kind === item.kind && x.id === item.id);
  if (existing) {
    save(items.map(x => x === existing ? { ...x, quantity: Math.min(100000, x.quantity + qty) } : x));
  } else {
    save([...items, { ...item, quantity: qty }]);
  }
}

export function setEnquiryQuantity(kind: EnquiryItem["kind"], id: string, quantity: number) {
  const qty = Math.max(1, Math.min(100000, Math.trunc(quantity)));
  save(decode(browserSnapshot()).map(x => x.kind === kind && x.id === id ? { ...x, quantity: qty } : x));
}

export function removeEnquiryItem(kind: EnquiryItem["kind"], id: string) {
  save(decode(browserSnapshot()).filter(x => !(x.kind === kind && x.id === id)));
}

export function enquirySummary(items: EnquiryItem[]): string {
  return items.map(x => `${x.kind === "rental" ? "Equipment hire" : "Food & pastries"} | ${x.category} | ${x.name} | Quantity: ${x.quantity}`).join("\n");
}
