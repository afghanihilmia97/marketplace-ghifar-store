import Link from "next/link";
import { EmptyState, ErrorState } from "@/components/ui/state-panels";
import { ProductCard } from "@/features/catalog/components/product-card";
import { RecentlyViewedSection } from "@/features/catalog/components/recently-viewed";
import { StoreCard } from "@/features/catalog/components/store-card";
import {
  getActiveCategories,
  getActiveStores,
  getCatalogProducts,
} from "@/features/catalog/queries";
import { getActivePublicPromotions } from "@/features/promotions/queries";
import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [categoriesResult, latestProductsResult, storesResult, activePromos] =
    await Promise.all([
      getActiveCategories(),
      getCatalogProducts({ urut: "terbaru", pageSize: 6 }),
      getActiveStores(6),
      getActivePublicPromotions(4),
    ]);

  let homeAnnouncement: string | null = null;
  if (hasSupabasePublicEnv()) {
    try {
      const supabase = await createClient();
      const { data: setting } = await supabase
        .from("platform_settings")
        .select("value")
        .eq("key", "home_announcement")
        .eq("is_public", true)
        .maybeSingle();
      if (typeof setting?.value === "string" && setting.value.trim()) {
        homeAnnouncement = setting.value.trim();
      }
    } catch {
      homeAnnouncement = null;
    }
  }

  const rootCategories = categoriesResult.ok
    ? categoriesResult.data.filter((cat) => cat.parent_id === null)
    : [];

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:space-y-16 sm:px-6 sm:py-12">
      {homeAnnouncement ? (
        <div
          role="status"
          className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-center text-sm font-medium text-brand-900"
        >
          {homeAnnouncement}
        </div>
      ) : null}

      {/* Hero pencarian langsung ke katalog */}
      <section className="rounded-2xl border border-neutral-200 bg-white px-6 py-8 sm:px-10 sm:py-12">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
            Marketplace Ghifar Store
          </p>
          <h1 className="mt-2.5 text-2xl font-bold leading-tight tracking-tight text-neutral-900 sm:text-4xl">
            Temukan produk digital, fisik, dan jasa langsung dari toko terverifikasi
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-neutral-600 sm:text-base">
            Cari berdasarkan kategori atau kota toko, bandingkan detail produk,
            lalu hubungi penjual langsung lewat WhatsApp.
          </p>

          <form
            action="/katalog"
            method="GET"
            role="search"
            aria-label="Cari produk di beranda"
            className="mt-6 flex flex-col gap-2.5 sm:flex-row"
          >
            <label htmlFor="hero-search-input" className="sr-only">
              Kata kunci produk
            </label>
            <input
              id="hero-search-input"
              name="q"
              type="search"
              placeholder="Cari template website, jasa desain, atau produk..."
              className="min-h-[48px] flex-1 rounded-lg border border-neutral-300 bg-canvas px-4 text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-brand-600 focus:bg-white"
            />
            <button
              type="submit"
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-lg bg-brand-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
            >
              Cari di Katalog
            </button>
          </form>

          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href="/katalog"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-300 bg-canvas px-4 text-sm font-semibold text-neutral-900 transition-colors hover:border-brand-600 hover:bg-brand-50 hover:text-brand-700"
            >
              Lihat Semua Produk
            </Link>
            <Link
              href="/dekat-saya"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-300 bg-canvas px-4 text-sm font-semibold text-neutral-900 transition-colors hover:border-brand-600 hover:bg-brand-50 hover:text-brand-700"
            >
              Peta Toko Terdekat
            </Link>
            <Link
              href="/asisten"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-300 bg-canvas px-4 text-sm font-semibold text-neutral-900 transition-colors hover:border-brand-600 hover:bg-brand-50 hover:text-brand-700"
            >
              Asisten Belanja
            </Link>
            <Link
              href="/buka-sekarang"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-300 bg-canvas px-4 text-sm font-semibold text-neutral-900 transition-colors hover:border-brand-600 hover:bg-brand-50 hover:text-brand-700"
            >
              Buka Sekarang
            </Link>
            <Link
              href="/permintaan"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-300 bg-canvas px-4 text-sm font-semibold text-neutral-900 transition-colors hover:border-brand-600 hover:bg-brand-50 hover:text-brand-700"
            >
              Tulis Permintaan
            </Link>
          </div>
        </div>
      </section>

      <RecentlyViewedSection />

      {activePromos.length > 0 ? (
        <section aria-labelledby="home-promos-heading" className="space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2
              id="home-promos-heading"
              className="text-xl font-bold tracking-tight text-neutral-900"
            >
              Promo Lokal Aktif
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {activePromos.map((promo) => (
              <Link
                key={promo.id}
                href={`/toko/${promo.storeSlug}`}
                className="rounded-xl border border-brand-200 bg-brand-50 p-4 transition-colors hover:border-brand-600"
              >
                {promo.discountLabel ? (
                  <span className="inline-block rounded-md bg-brand-600 px-2 py-0.5 text-xs font-semibold text-white">
                    {promo.discountLabel}
                  </span>
                ) : null}
                <h3 className="mt-2 text-sm font-bold text-neutral-900">
                  {promo.title}
                </h3>
                <p className="mt-1 text-xs font-medium text-brand-800">
                  {promo.storeName}
                </p>
                {promo.description ? (
                  <p className="mt-1.5 line-clamp-2 text-xs text-neutral-700">
                    {promo.description}
                  </p>
                ) : null}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* Kategori */}
      <section aria-labelledby="section-categories">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="section-categories"
              className="text-xl font-bold tracking-tight text-neutral-900"
            >
              Kategori Produk
            </h2>
            <p className="mt-1 text-sm text-neutral-600">
              Pilih kategori untuk menyaring katalog secara langsung.
            </p>
          </div>
          <Link
            href="/katalog"
            className="inline-flex min-h-[44px] items-center text-sm font-semibold text-brand-700 hover:underline"
          >
            Buka Filter Lengkap
          </Link>
        </div>

        <div className="mt-5">
          {!categoriesResult.ok ? (
            <ErrorState
              title="Kategori belum dapat dimuat"
              message={categoriesResult.message}
              code={categoriesResult.code}
            />
          ) : rootCategories.length === 0 ? (
            <EmptyState
              title="Belum ada kategori aktif"
              description="Jalankan seed kategori di Supabase (001_initial_categories.sql) agar daftar kategori tampil di sini."
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {rootCategories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/katalog?kategori=${encodeURIComponent(cat.slug)}`}
                  className="flex min-h-[88px] flex-col justify-between rounded-xl border border-neutral-200 bg-white p-4 transition-colors hover:border-brand-600 hover:bg-brand-50/40"
                >
                  <p className="text-sm font-semibold text-neutral-900">
                    {cat.name}
                  </p>
                  {cat.description ? (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-neutral-600">
                      {cat.description}
                    </p>
                  ) : null}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Produk Terbaru */}
      <section aria-labelledby="section-latest-products">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="section-latest-products"
              className="text-xl font-bold tracking-tight text-neutral-900"
            >
              Produk Terbaru
            </h2>
            <p className="mt-1 text-sm text-neutral-600">
              Daftar produk terpublikasi terbaru dari toko aktif di Supabase.
            </p>
          </div>
          <Link
            href="/katalog"
            className="inline-flex min-h-[44px] items-center text-sm font-semibold text-brand-700 hover:underline"
          >
            Lihat Semua Katalog
          </Link>
        </div>

        <div className="mt-5">
          {!latestProductsResult.ok ? (
            <ErrorState
              title="Produk terbaru belum dapat dimuat"
              message={latestProductsResult.message}
              code={latestProductsResult.code}
            />
          ) : latestProductsResult.data.products.length === 0 ? (
            <EmptyState
              title="Belum ada produk yang dipublikasikan"
              description="Katalog akan otomatis menampilkan produk setelah toko aktif memublikasikan produk di database Supabase."
              actionLabel="Buka Halaman Katalog"
              actionHref="/katalog"
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {latestProductsResult.data.products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Toko Aktif */}
      <section aria-labelledby="section-active-stores">
        <div>
          <h2
            id="section-active-stores"
            className="text-xl font-bold tracking-tight text-neutral-900"
          >
            Toko Aktif
          </h2>
          <p className="mt-1 text-sm text-neutral-600">
            Kunjungi profil toko untuk melihat seluruh katalog dan kontak WhatsApp resmi mereka.
          </p>
        </div>

        <div className="mt-5">
          {!storesResult.ok ? (
            <ErrorState
              title="Daftar toko belum dapat dimuat"
              message={storesResult.message}
              code={storesResult.code}
            />
          ) : storesResult.data.length === 0 ? (
            <EmptyState
              title="Belum ada toko aktif"
              description="Toko yang berstatus aktif di tabel public.stores akan langsung tampil di bagian ini."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {storesResult.data.map((store) => (
                <StoreCard key={store.id} store={store} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
