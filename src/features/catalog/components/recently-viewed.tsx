"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatIdr } from "@/lib/utils";

type RecentProductItem = {
  slug: string;
  title: string;
  priceIdr: number;
  storeName: string;
};

const STORAGE_KEY = "ghifar_recent_products_v1";

export function RecentlyViewedTracker({
  slug,
  title,
  priceIdr,
  storeName,
}: RecentProductItem) {
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const list = raw ? (JSON.parse(raw) as RecentProductItem[]) : [];
      const filtered = list.filter((entry) => entry.slug !== slug);
      const next = [{ slug, title, priceIdr, storeName }, ...filtered].slice(
        0,
        6,
      );
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Abaikan bila localStorage diblokir
    }
  }, [slug, title, priceIdr, storeName]);

  return null;
}

export function RecentlyViewedSection() {
  const [items, setItems] = useState<RecentProductItem[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          setItems(parsed as RecentProductItem[]);
        }
      }
    } catch {
      setItems([]);
    }
  }, []);

  if (items.length === 0) return null;

  return (
    <section aria-labelledby="recent-viewed-heading" className="space-y-4">
      <h2
        id="recent-viewed-heading"
        className="text-xl font-bold tracking-tight text-neutral-900"
      >
        Terakhir Dilihat
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <Link
            key={item.slug}
            href={`/produk/${item.slug}`}
            className="rounded-xl border border-neutral-200 bg-white p-4 transition-colors hover:border-brand-600"
          >
            <p className="truncate text-sm font-bold text-neutral-900">
              {item.title}
            </p>
            <p className="mt-1 text-sm font-semibold text-brand-700">
              {formatIdr(item.priceIdr)}
            </p>
            <p className="mt-0.5 truncate text-xs text-neutral-500">
              {item.storeName}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
