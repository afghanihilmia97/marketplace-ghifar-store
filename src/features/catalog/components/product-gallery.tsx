"use client";

import Image from "next/image";
import { useState } from "react";
import type { PublicProductImage } from "@/features/catalog/types";
import { cn } from "@/lib/utils";

interface ProductGalleryProps {
  title: string;
  images: PublicProductImage[];
}

export function ProductGallery({ title, images }: ProductGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const activeImage = images[selectedIndex] ?? images[0] ?? null;

  if (!activeImage) {
    return (
      <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-xl border border-neutral-200 bg-white px-6 text-center">
        <p className="text-sm font-semibold text-neutral-700">
          Gambar produk belum diunggah
        </p>
        <p className="mt-1 text-xs text-neutral-500">
          Hubungi toko via WhatsApp untuk meminta pratinjau produk ini.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-neutral-200 bg-white">
        <Image
          src={activeImage.url}
          alt={activeImage.alt_text || title}
          fill
          priority
          unoptimized
          sizes="(max-width: 1024px) 100vw, 55vw"
          className="object-cover"
        />
      </div>

      {images.length > 1 ? (
        <div
          role="group"
          aria-label="Galeri gambar produk"
          className="flex gap-2.5 overflow-x-auto pb-1"
        >
          {images.map((img, index) => {
            const isSelected = index === selectedIndex;
            return (
              <button
                key={img.id}
                type="button"
                onClick={() => setSelectedIndex(index)}
                aria-label={`Lihat gambar ${index + 1} dari ${images.length}`}
                aria-pressed={isSelected}
                className={cn(
                  "relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 bg-white transition-colors",
                  isSelected
                    ? "border-brand-600"
                    : "border-neutral-200 hover:border-neutral-400",
                )}
              >
                <Image
                  src={img.url}
                  alt={img.alt_text || `${title} gambar ${index + 1}`}
                  fill
                  unoptimized
                  sizes="80px"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
