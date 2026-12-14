"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export type HeaderDistrictOption = {
  slug: string;
  name: string;
  cityName: string;
};

const STORAGE_KEY = "ghifar_active_district_v1";

export function ActiveLocationPicker({
  districts,
}: {
  districts: HeaderDistrictOption[];
}) {
  const router = useRouter();
  const [selectedSlug, setSelectedSlug] = useState("");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved && districts.some((d) => d.slug === saved)) {
        setSelectedSlug(saved);
      }
    } catch {
      // Abaikan bila localStorage tidak tersedia
    }
  }, [districts]);

  if (districts.length === 0) return null;

  return (
    <div className="flex items-center gap-1.5">
      <label htmlFor="header-active-location" className="sr-only">
        Pilih wilayah aktif Anda
      </label>
      <select
        id="header-active-location"
        value={selectedSlug}
        onChange={(event) => {
          const slug = event.target.value;
          setSelectedSlug(slug);
          try {
            if (slug) window.localStorage.setItem(STORAGE_KEY, slug);
            else window.localStorage.removeItem(STORAGE_KEY);
          } catch {
            // Abaikan
          }
          if (slug) {
            router.push(`/katalog?lokasi=${encodeURIComponent(slug)}`);
          } else {
            router.push("/katalog");
          }
        }}
        className="min-h-[38px] max-w-[160px] rounded-lg border border-neutral-300 bg-canvas px-2.5 text-xs font-medium text-neutral-800 focus:border-brand-600 focus:bg-white focus:outline-none"
      >
        <option value="">Semua Wilayah</option>
        {districts.map((d) => (
          <option key={d.slug} value={d.slug}>
            {d.name}
          </option>
        ))}
      </select>
    </div>
  );
}
