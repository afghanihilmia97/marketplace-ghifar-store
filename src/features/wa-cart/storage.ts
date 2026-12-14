"use client";

export type WaCartItem = {
  key: string;
  productId: string;
  productTitle: string;
  productSlug: string;
  priceIdr: number;
  unit: string;
  variant: string | null;
  qty: number;
  storeId: string;
  storeName: string;
  storeSlug: string;
  storeWhatsapp: string | null;
};

const STORAGE_KEY = "ghifar_wa_cart_v1";
const EVENT_NAME = "ghifar:wa-cart-updated";

export function readWaCart(): WaCartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as WaCartItem[]) : [];
  } catch {
    return [];
  }
}

function writeWaCart(items: WaCartItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event(EVENT_NAME));
  } catch {
    // Abaikan jika storage penuh/diblokir
  }
}

export function addToWaCart(item: Omit<WaCartItem, "key" | "qty">): void {
  const key = `${item.productId}::${item.variant ?? ""}`;
  const current = readWaCart();
  const existing = current.find((entry) => entry.key === key);
  if (existing) {
    existing.qty = Math.min(99, existing.qty + 1);
  } else {
    current.push({ ...item, key, qty: 1 });
  }
  writeWaCart(current);
}

export function updateWaCartQty(key: string, delta: number): void {
  const next = readWaCart()
    .map((entry) =>
      entry.key === key ? { ...entry, qty: entry.qty + delta } : entry,
    )
    .filter((entry) => entry.qty > 0);
  writeWaCart(next);
}

export function clearStoreFromWaCart(storeId: string): void {
  writeWaCart(readWaCart().filter((entry) => entry.storeId !== storeId));
}

export function subscribeWaCart(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(EVENT_NAME, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT_NAME, callback);
    window.removeEventListener("storage", callback);
  };
}
