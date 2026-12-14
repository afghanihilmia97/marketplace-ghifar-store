"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type NotificationItem = {
  id: string;
  title: string;
  body: string | null;
  href: string | null;
  is_read: boolean;
  created_at: string;
};

export function NotificationBell({ dark = false }: { dark?: boolean }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    fetch("/api/notifications")
      .then((res) => res.json())
      .then((data: { notifications?: NotificationItem[]; unreadCount?: number }) => {
        if (!active) return;
        setItems(data.notifications ?? []);
        setUnreadCount(data.unreadCount ?? 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleMarkAllRead = async () => {
    setUnreadCount(0);
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await fetch("/api/notifications", { method: "PATCH" }).catch(() => {});
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={`Notifikasi (${unreadCount} belum dibaca)`}
        className={
          dark
            ? "inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-800 px-3 text-xs font-semibold text-white hover:bg-neutral-700"
            : "inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
        }
      >
        <span>Notifikasi</span>
        {unreadCount > 0 ? (
          <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-600 px-1 text-[11px] font-bold text-white">
            {unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 z-50 mt-2 w-80 rounded-xl border border-neutral-200 bg-white p-4 text-neutral-900 shadow-lg">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
            <span className="text-xs font-bold">Notifikasi</span>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-[11px] font-semibold text-brand-700 hover:underline"
              >
                Tandai semua dibaca
              </button>
            ) : null}
          </div>

          {items.length === 0 ? (
            <p className="py-4 text-center text-xs text-neutral-500">
              Belum ada notifikasi.
            </p>
          ) : (
            <ul className="mt-2 max-h-64 divide-y divide-neutral-100 overflow-y-auto text-xs">
              {items.map((item) => (
                <li key={item.id} className="py-2.5">
                  <p className="font-semibold text-neutral-900">{item.title}</p>
                  {item.body ? (
                    <p className="mt-0.5 text-neutral-600">{item.body}</p>
                  ) : null}
                  {item.href ? (
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="mt-1 inline-block font-semibold text-brand-700 hover:underline"
                    >
                      Buka
                    </Link>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
