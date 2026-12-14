import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/ui/state-panels";
import { ProductCard } from "@/features/catalog/components/product-card";
import { StoreCard } from "@/features/catalog/components/store-card";
import { getActiveStores, getCatalogProducts } from "@/features/catalog/queries";
import { getActivePublicPromotions } from "@/features/promotions/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Buka Sekarang & Promo Sekitar | Ghifar Store",
  description:
    "Temukan toko lokal yang sedang buka sekarang, promo aktif hari ini, dan produk siap pesan langsung lewat WhatsApp.",
};

export default async function OpenNowPage() {
  const [storesRes, productsRes, promos] = await Promise.all([
    getActiveStores(24),
    getCatalogProducts({ buka: true, urut: "terbaru", pageSize: 12 }),
    getActivePublicPromotions(6),
  ]);

  const openStores = storesRes.ok
    ? storesRes.data.filter((s) => s.is_open_now)
    : [];
  const openProducts = productsRes.ok ? productsRes.data.products : [];

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-6 sm:px-6 sm:py-10">
      <section className="rounded-2xl border border-brand-200 bg-brand-50 p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
          Toko Buka Sekarang & Promo Sekitar
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-700">
          Butuh barang atau jasa hari ini juga? Semua daftar di bawah hanya menampilkan toko yang sedang buka beserta promo aktifnya.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/dekat-saya"
            className="inline-flex min-h-[44px] items-center rounded-lg bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Buka Peta Near You
          </Link>
          <Link
            href="/permintaan"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-brand-300 bg-white px-4 text-sm font-semibold text-brand-800 hover:bg-brand-100"
          >
            Tidak Ketemu? Tulis Permintaan
          </Link>
        </div>
      </section>

      {promos.length > 0 ? (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-neutral-900">
            Promo Aktif Hari Ini ({promos.length})
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {promos.map((promo) => (
              <Link
                key={promo.id}
                href={`/toko/${promo.storeSlug}`}
                className="rounded-xl border border-brand-200 bg-white p-5 transition-colors hover:border-brand-600"
              >
                {promo.discountLabel ? (
                  <span className="inline-block rounded-md bg-brand-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                    {promo.discountLabel}
                  </span>
                ) : null}
                <h3 className="mt-2 text-base font-bold text-neutral-900">
                  {promo.title}
                </h3>
                <p className="mt-1 text-xs font-semibold text-brand-700">
                  {promo.storeName}
                </p>
                {promo.description ? (
                  <p className="mt-1.5 text-xs text-neutral-600">
                    {promo.description}
                  </p>
                ) : null}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-neutral-900">
          Toko Sedang Buka ({openStores.length})
        </h2>
        {openStores.length === 0 ? (
          <EmptyState
            title="Belum ada toko berstatus buka saat ini"
            description="Coba lihat seluruh katalog atau cek jadwal jam operasional di halaman masing-masing toko."
            actionLabel="Lihat Semua Katalog"
            actionHref="/katalog"
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {openStores.map((store) => (
              <StoreCard key={store.id} store={store} />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-neutral-900">
          Produk dari Toko Buka ({openProducts.length})
        </h2>
        {openProducts.length === 0 ? (
          <EmptyState
            title="Belum ada produk dari toko yang buka"
            description="Jelajahi katalog lengkap untuk menemukan produk lokal lainnya."
            actionLabel="Buka Katalog"
            actionHref="/katalog"
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {openProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
