"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type {
  CatalogSortOption,
  PublicCategory,
  PublicDistrict,
} from "@/features/catalog/types";

interface CatalogFiltersProps {
  categories: PublicCategory[];
  districts: PublicDistrict[];
  current: {
    q: string;
    kategori: string;
    lokasi: string;
    buka: boolean;
    urut: CatalogSortOption;
  };
}

const SORT_OPTIONS: { value: CatalogSortOption; label: string }[] = [
  { value: "terbaru", label: "Terbaru" },
  { value: "termurah", label: "Harga Termurah" },
  { value: "termahal", label: "Harga Termahal" },
];

export function CatalogFilters({
  categories,
  districts,
  current,
}: CatalogFiltersProps) {
  const router = useRouter();
  const [q, setQ] = useState(current.q);
  const [kategori, setKategori] = useState(current.kategori);
  const [lokasi, setLokasi] = useState(current.lokasi);
  const [buka, setBuka] = useState(current.buka);
  const [urut, setUrut] = useState<CatalogSortOption>(current.urut);
  const [mobileOpen, setMobileOpen] = useState(false);

  const rootCategories = categories.filter((c) => c.parent_id === null);
  const childrenByParent = new Map<string, PublicCategory[]>();
  for (const cat of categories) {
    if (cat.parent_id) {
      const list = childrenByParent.get(cat.parent_id) ?? [];
      list.push(cat);
      childrenByParent.set(cat.parent_id, list);
    }
  }

  const pushFilters = (next: {
    q: string;
    kategori: string;
    lokasi: string;
    buka: boolean;
    urut: CatalogSortOption;
  }) => {
    const params = new URLSearchParams();
    if (next.q.trim()) params.set("q", next.q.trim());
    if (next.kategori) params.set("kategori", next.kategori);
    if (next.lokasi) params.set("lokasi", next.lokasi);
    if (next.buka) params.set("buka", "1");
    if (next.urut && next.urut !== "terbaru") params.set("urut", next.urut);

    const qs = params.toString();
    router.push(qs ? `/katalog?${qs}` : "/katalog");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMobileOpen(false);
    pushFilters({ q, kategori, lokasi, buka, urut });
  };

  const handleReset = () => {
    setQ("");
    setKategori("");
    setLokasi("");
    setBuka(false);
    setUrut("terbaru");
    setMobileOpen(false);
    router.push("/katalog");
  };

  const activeFilterCount = [
    current.q,
    current.kategori,
    current.lokasi,
    current.buka ? "1" : "",
  ].filter(Boolean).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="catalog-filter-form"
          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 text-sm font-semibold text-neutral-900 hover:bg-neutral-50"
        >
          <span>{mobileOpen ? "Sembunyikan Filter" : "Filter & Urutkan"}</span>
          {activeFilterCount > 0 ? (
            <span className="rounded-full bg-brand-600 px-2 py-0.5 text-xs font-semibold text-white">
              {activeFilterCount}
            </span>
          ) : null}
        </button>

        {activeFilterCount > 0 ? (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
          >
            Reset
          </button>
        ) : null}
      </div>

      <form
        id="catalog-filter-form"
        onSubmit={handleSubmit}
        className={`rounded-xl border border-neutral-200 bg-white p-5 ${
          mobileOpen ? "block" : "hidden lg:block"
        }`}
      >
        <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
          <h2 className="text-sm font-bold text-neutral-900">
            Filter Katalog
          </h2>
          {activeFilterCount > 0 ? (
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-semibold text-brand-700 hover:underline"
            >
              Reset Semua
            </button>
          ) : null}
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="filter-q"
              className="block text-xs font-semibold text-neutral-700"
            >
              Kata Kunci
            </label>
            <input
              id="filter-q"
              type="search"
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Cari produk atau toko sekitar..."
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-neutral-300 bg-canvas px-3 text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-brand-600 focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="filter-kategori"
              className="block text-xs font-semibold text-neutral-700"
            >
              Kategori
            </label>
            <select
              id="filter-kategori"
              value={kategori}
              onChange={(event) => {
                const value = event.target.value;
                setKategori(value);
                pushFilters({ q, kategori: value, lokasi, buka, urut });
              }}
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-brand-600"
            >
              <option value="">Semua Kategori</option>
              {rootCategories.map((root) => {
                const subItems = childrenByParent.get(root.id) ?? [];
                return (
                  <optgroup key={root.id} label={root.name}>
                    <option value={root.slug}>Semua {root.name}</option>
                    {subItems.map((child) => (
                      <option key={child.id} value={child.slug}>
                        {child.name}
                      </option>
                    ))}
                  </optgroup>
                );
              })}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-lokasi"
              className="block text-xs font-semibold text-neutral-700"
            >
              Kecamatan / Wilayah
            </label>
            <select
              id="filter-lokasi"
              value={lokasi}
              onChange={(event) => {
                const value = event.target.value;
                setLokasi(value);
                pushFilters({ q, kategori, lokasi: value, buka, urut });
              }}
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-brand-600"
            >
              <option value="">Semua Kecamatan</option>
              {districts.map((dist) => (
                <option key={dist.id} value={dist.slug}>
                  {dist.name}, {dist.city_name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <input
              id="filter-buka"
              type="checkbox"
              checked={buka}
              onChange={(event) => {
                const checked = event.target.checked;
                setBuka(checked);
                pushFilters({ q, kategori, lokasi, buka: checked, urut });
              }}
              className="h-4 w-4 rounded border-neutral-300 text-brand-600"
            />
            <label
              htmlFor="filter-buka"
              className="text-sm font-medium text-neutral-800"
            >
              Hanya toko yang sedang buka
            </label>
          </div>

          <div>
            <label
              htmlFor="filter-urut"
              className="block text-xs font-semibold text-neutral-700"
            >
              Urutkan
            </label>
            <select
              id="filter-urut"
              value={urut}
              onChange={(event) => {
                const value = event.target.value as CatalogSortOption;
                setUrut(value);
                pushFilters({ q, kategori, lokasi, buka, urut: value });
              }}
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-brand-600"
            >
              {SORT_OPTIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
          >
            Terapkan Filter
          </button>
        </div>
      </form>
    </div>
  );
}
