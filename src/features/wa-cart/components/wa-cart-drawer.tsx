"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { trackClickEvent } from "@/features/analytics/client";
import {
  clearStoreFromWaCart,
  readWaCart,
  subscribeWaCart,
  updateWaCartQty,
  type WaCartItem,
} from "@/features/wa-cart/storage";
import { buildWhatsAppUrl, formatIdr } from "@/lib/utils";

export function WaCartDrawer() {
  const [items, setItems] = useState<WaCartItem[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setItems(readWaCart());
    return subscribeWaCart(() => setItems(readWaCart()));
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + item.qty, 0),
    [items],
  );

  const groupedByStore = useMemo(() => {
    const map = new Map<
      string,
      {
        storeId: string;
        storeName: string;
        storeSlug: string;
        storeWhatsapp: string | null;
        items: WaCartItem[];
        subtotal: number;
      }
    >();

    for (const item of items) {
      const existing = map.get(item.storeId);
      if (existing) {
        existing.items.push(item);
        existing.subtotal += item.priceIdr * item.qty;
      } else {
        map.set(item.storeId, {
          storeId: item.storeId,
          storeName: item.storeName,
          storeSlug: item.storeSlug,
          storeWhatsapp: item.storeWhatsapp,
          items: [item],
          subtotal: item.priceIdr * item.qty,
        });
      }
    }

    return Array.from(map.values());
  }, [items]);

  if (totalCount === 0 && !open) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Buka Daftar Pesanan WhatsApp (${totalCount} item)`}
        className="fixed bottom-20 right-4 z-40 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-whatsapp-600 px-4 text-xs font-bold text-white shadow-lg transition-colors hover:bg-whatsapp-700 md:bottom-6"
      >
        <span>Daftar WA</span>
        <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-full bg-white px-1.5 text-xs font-bold text-whatsapp-700">
          {totalCount}
        </span>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wa-cart-title"
          className="fixed inset-0 z-50 flex justify-end bg-neutral-950/50"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
              <div>
                <h2
                  id="wa-cart-title"
                  className="text-base font-bold text-neutral-900"
                >
                  Daftar Pesanan WhatsApp
                </h2>
                <p className="text-xs text-neutral-500">
                  Kirim daftar belanja langsung ke WhatsApp masing-masing toko.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex min-h-[36px] items-center rounded-lg border border-neutral-200 px-3 text-xs font-semibold text-neutral-700 hover:bg-neutral-100"
              >
                Tutup
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {groupedByStore.length === 0 ? (
                <p className="text-sm text-neutral-600">
                  Daftar pesanan WhatsApp Anda masih kosong.
                </p>
              ) : (
                groupedByStore.map((group) => {
                  const lines = group.items.map(
                    (it, idx) =>
                      `${idx + 1}. ${it.productTitle}${it.variant ? ` (${it.variant})` : ""} x${it.qty} = ${formatIdr(it.priceIdr * it.qty)}`,
                  );
                  const waMessage = `Halo ${group.storeName}, saya ingin menanyakan ketersediaan & memesan produk berikut dari Ghifar Store:\n\n${lines.join("\n")}\n\nEstimasi total: ${formatIdr(group.subtotal)}\nApakah semua item tersedia?`;
                  const waHref = buildWhatsAppUrl(group.storeWhatsapp, waMessage);

                  return (
                    <section
                      key={group.storeId}
                      className="rounded-xl border border-neutral-200 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-neutral-100 pb-2">
                        <Link
                          href={`/toko/${group.storeSlug}`}
                          onClick={() => setOpen(false)}
                          className="text-sm font-bold text-neutral-900 hover:text-brand-700 hover:underline"
                        >
                          {group.storeName}
                        </Link>
                        <button
                          type="button"
                          onClick={() => clearStoreFromWaCart(group.storeId)}
                          className="text-xs font-medium text-neutral-500 hover:text-red-700"
                        >
                          Kosongkan
                        </button>
                      </div>

                      <ul className="space-y-2.5">
                        {group.items.map((item) => (
                          <li
                            key={item.key}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-neutral-900">
                                {item.productTitle}
                              </p>
                              <p className="text-neutral-500">
                                {item.variant ? `Varian: ${item.variant} | ` : ""}
                                {formatIdr(item.priceIdr)} / {item.unit}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                aria-label={`Kurangi ${item.productTitle}`}
                                onClick={() => updateWaCartQty(item.key, -1)}
                                className="flex h-8 w-8 items-center justify-center rounded-md border border-neutral-300 font-bold text-neutral-800 hover:bg-neutral-100"
                              >
                                -
                              </button>
                              <span className="w-6 text-center font-semibold text-neutral-900">
                                {item.qty}
                              </span>
                              <button
                                type="button"
                                aria-label={`Tambah ${item.productTitle}`}
                                onClick={() => updateWaCartQty(item.key, 1)}
                                className="flex h-8 w-8 items-center justify-center rounded-md border border-neutral-300 font-bold text-neutral-800 hover:bg-neutral-100"
                              >
                                +
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>

                      <div className="flex items-center justify-between border-t border-neutral-100 pt-2.5 text-sm font-bold text-neutral-900">
                        <span>Estimasi Total</span>
                        <span className="text-brand-700">
                          {formatIdr(group.subtotal)}
                        </span>
                      </div>

                      {waHref ? (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() =>
                            trackClickEvent({
                              eventType: "whatsapp_click",
                              storeId: group.storeId,
                              source: "wa_cart_drawer",
                            })
                          }
                          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-whatsapp-600 px-4 text-xs font-semibold text-white hover:bg-whatsapp-700"
                        >
                          Kirim Daftar Pesanan ke WhatsApp
                        </a>
                      ) : (
                        <p className="text-xs text-neutral-500">
                          Nomor WhatsApp toko belum tersedia.
                        </p>
                      )}
                    </section>
                  );
                })
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
