import Image from "next/image";
import Link from "next/link";
import type { PublicStore } from "@/features/catalog/types";
import { formatStoreLocation, getInitials } from "@/lib/utils";

interface StoreCardProps {
  store: PublicStore;
}

export function StoreCard({ store }: StoreCardProps) {
  const location = formatStoreLocation(store.district_name, store.city_name);

  return (
    <article className="flex flex-col rounded-xl border border-neutral-200 bg-white p-5 transition-colors hover:border-neutral-300">
      <div className="flex items-center gap-3.5">
        {store.logo_url ? (
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-neutral-200 bg-canvas">
            <Image
              src={store.logo_url}
              alt={`Logo ${store.name}`}
              fill
              unoptimized
              sizes="48px"
              className="object-cover"
            />
          </div>
        ) : (
          <div
            aria-hidden="true"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-sm font-bold text-brand-700"
          >
            {getInitials(store.name)}
          </div>
        )}

        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-neutral-900">
            <Link
              href={`/toko/${store.slug}`}
              className="hover:text-brand-700 hover:underline"
            >
              {store.name}
            </Link>
          </h3>
          <p className="mt-0.5 truncate text-xs text-neutral-600">
            {location ?? "Lokasi belum dicantumkan"}
          </p>
        </div>
      </div>

      {store.description ? (
        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-neutral-600">
          {store.description}
        </p>
      ) : null}

      <div className="mt-auto pt-4">
        <Link
          href={`/toko/${store.slug}`}
          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-neutral-300 bg-canvas px-4 text-sm font-semibold text-neutral-900 transition-colors hover:border-brand-600 hover:bg-brand-50 hover:text-brand-700"
        >
          Kunjungi Profil Toko
        </Link>
      </div>
    </article>
  );
}
