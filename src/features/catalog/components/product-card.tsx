import Image from "next/image";
import Link from "next/link";
import type { PublicProductCard } from "@/features/catalog/types";
import {
  formatIdr,
  formatStoreLocation,
  getAvailabilityLabel,
} from "@/lib/utils";

interface ProductCardProps {
  product: PublicProductCard;
}

export function ProductCard({ product }: ProductCardProps) {
  const location = formatStoreLocation(
    product.store.district_name,
    product.store.city_name,
  );
  const availabilityLabel = product.availability
    ? getAvailabilityLabel(product.availability.status)
    : "Cek Stok";
  const hasDiscount =
    product.compare_at_price_idr !== null &&
    product.compare_at_price_idr > product.price_idr;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white transition-colors hover:border-neutral-300">
      <Link
        href={`/produk/${product.slug}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-neutral-100"
      >
        {product.primaryImage ? (
          <Image
            src={product.primaryImage.url}
            alt={product.primaryImage.alt_text || product.title}
            fill
            unoptimized
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center px-4 text-center">
            <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
              {availabilityLabel}
            </span>
            <span className="mt-1 text-xs text-neutral-500">
              Gambar belum tersedia
            </span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Link
            href={`/katalog?kategori=${encodeURIComponent(product.category.slug)}`}
            className="font-medium text-brand-700 hover:underline"
          >
            {product.category.name}
          </Link>
          <span aria-hidden="true" className="text-neutral-300">
            /
          </span>
          <span className="text-neutral-600">{availabilityLabel}</span>
        </div>

        <h3 className="mt-2 line-clamp-2 text-base font-semibold leading-snug text-neutral-900">
          <Link
            href={`/produk/${product.slug}`}
            className="hover:text-brand-700 hover:underline"
          >
            {product.title}
          </Link>
        </h3>

        {product.short_description ? (
          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-neutral-600">
            {product.short_description}
          </p>
        ) : null}

        <div className="mt-auto pt-4">
          <div className="flex flex-wrap items-baseline gap-2">
            <p className="text-lg font-bold tabular-nums text-neutral-900">
              {formatIdr(product.price_idr)}
            </p>
            {hasDiscount && product.compare_at_price_idr !== null ? (
              <p className="text-xs tabular-nums text-neutral-500 line-through">
                {formatIdr(product.compare_at_price_idr)}
              </p>
            ) : null}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 pt-3 text-xs text-neutral-600">
            <Link
              href={`/toko/${product.store.slug}`}
              className="font-medium text-neutral-800 hover:text-brand-700 hover:underline"
            >
              {product.store.name}
            </Link>
            {location ? (
              <span className="truncate text-neutral-600">{location}</span>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}
