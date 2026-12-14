import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, ErrorState } from "@/components/ui/state-panels";
import { CatalogFilters } from "@/features/catalog/components/catalog-filters";
import { ProductCard } from "@/features/catalog/components/product-card";
import {
  getActiveCategories,
  getAvailableDistricts,
  getCatalogProducts,
} from "@/features/catalog/queries";
import type { CatalogSortOption } from "@/features/catalog/types";
import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Katalog Produk",
  description:
    "Cari dan saring produk lokal di Ghifar Store berdasarkan kategori, kecamatan, status toko buka, dan harga.",
};

interface CatalogPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function readSingleParam(value: string | string[] | undefined): string {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) return value[0]?.trim() ?? "";
  return "";
}

function parseSort(value: string): CatalogSortOption {
  if (value === "termurah" || value === "termahal") return value;
  return "terbaru";
}

function buildPageHref(
  current: {
    q: string;
    kategori: string;
    lokasi: string;
    buka: boolean;
    urut: CatalogSortOption;
  },
  page: number,
): string {
  const params = new URLSearchParams();
  if (current.q) params.set("q", current.q);
  if (current.kategori) params.set("kategori", current.kategori);
  if (current.lokasi) params.set("lokasi", current.lokasi);
  if (current.buka) params.set("buka", "1");
  if (current.urut !== "terbaru") params.set("urut", current.urut);
  if (page > 1) params.set("halaman", String(page));
  const qs = params.toString();
  return qs ? `/katalog?${qs}` : "/katalog";
}

export default async function CatalogPage({ searchParams }: CatalogPageProps) {
  const resolvedParams = await searchParams;
  const q = readSingleParam(resolvedParams.q);
  const kategori = readSingleParam(resolvedParams.kategori);
  const lokasi = readSingleParam(resolvedParams.lokasi);
  const buka = readSingleParam(resolvedParams.buka) === "1";
  const urut = parseSort(readSingleParam(resolvedParams.urut));
  const halamanNum = Number.parseInt(
    readSingleParam(resolvedParams.halaman) || "1",
    10,
  );
  const halaman =
    Number.isFinite(halamanNum) && halamanNum > 0 ? halamanNum : 1;

  const [categoriesResult, districtsResult, productsResult] = await Promise.all([
    getActiveCategories(),
    getAvailableDistricts(),
    getCatalogProducts({
      q: q || undefined,
      kategori: kategori || undefined,
      lokasi: lokasi || undefined,
      buka,
      urut,
      halaman,
      pageSize: 12,
    }),
  ]);

  const categories = categoriesResult.ok ? categoriesResult.data : [];
  const districts = districtsResult.ok ? districtsResult.data : [];

  if (q.length >= 2 && halaman === 1 && productsResult.ok && hasSupabasePublicEnv()) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const matchedDistrict = lokasi
        ? districts.find((d) => d.slug === lokasi)?.id ?? null
        : null;
      const matchedCategory = kategori
        ? categories.find((c) => c.slug === kategori)?.id ?? null
        : null;

      await supabase.from("search_logs").insert({
        query_text: q.slice(0, 120),
        district_id: matchedDistrict,
        category_id: matchedCategory,
        result_count: productsResult.data.totalCount,
        user_id: user?.id ?? null,
      });
    } catch {
      // Non-blocking: jangan ganggu render katalog bila log gagal
    }
  }

  const hasActiveFilters = Boolean(q || kategori || lokasi || buka);
  const currentFilterState = { q, kategori, lokasi, buka, urut };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="border-b border-neutral-200 pb-6">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
          Katalog Produk
        </h1>
        <p className="mt-1.5 text-sm text-neutral-600">
          Temukan produk dari toko sekitar berdasarkan kategori, kecamatan, dan
          status toko buka.
        </p>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start">
        <aside aria-label="Filter katalog produk">
          <CatalogFilters
            categories={categories}
            districts={districts}
            current={currentFilterState}
          />
        </aside>

        <section aria-label="Daftar produk" className="min-w-0 space-y-5">
          {productsResult.ok ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-neutral-600">
              <p>
                Menampilkan{" "}
                <span className="font-semibold tabular-nums text-neutral-900">
                  {productsResult.data.products.length}
                </span>{" "}
                dari{" "}
                <span className="font-semibold tabular-nums text-neutral-900">
                  {productsResult.data.totalCount}
                </span>{" "}
                produk
                {q ? ` untuk "${q}"` : ""}
              </p>

              {hasActiveFilters ? (
                <Link
                  href="/katalog"
                  className="text-sm font-semibold text-brand-700 hover:underline"
                >
                  Hapus semua filter
                </Link>
              ) : null}
            </div>
          ) : null}

          {!productsResult.ok ? (
            <ErrorState
              title="Katalog produk belum dapat dimuat"
              message={productsResult.message}
              code={productsResult.code}
            />
          ) : productsResult.data.products.length === 0 ? (
            <EmptyState
              title={
                hasActiveFilters
                  ? "Tidak ada produk yang cocok dengan filter"
                  : "Belum ada produk di katalog"
              }
              description={
                hasActiveFilters
                  ? "Coba ubah kata kunci pencarian, pilih kategori lain, atau reset filter wilayah."
                  : "Produk yang berstatus published dari toko aktif di Supabase akan langsung tampil di sini."
              }
              actionLabel={hasActiveFilters ? "Reset Semua Filter" : undefined}
              actionHref={hasActiveFilters ? "/katalog" : undefined}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {productsResult.data.products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {productsResult.data.totalPages > 1 ? (
                <nav
                  aria-label="Navigasi halaman katalog"
                  className="flex items-center justify-between border-t border-neutral-200 pt-5"
                >
                  {productsResult.data.page > 1 ? (
                    <Link
                      href={buildPageHref(
                        currentFilterState,
                        productsResult.data.page - 1,
                      )}
                      className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-300 bg-white px-4 text-sm font-semibold text-neutral-900 hover:bg-neutral-50"
                    >
                      Sebelumnya
                    </Link>
                  ) : (
                    <span className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-200 bg-neutral-100 px-4 text-sm font-medium text-neutral-500">
                      Sebelumnya
                    </span>
                  )}

                  <span className="text-sm tabular-nums text-neutral-600">
                    Halaman {productsResult.data.page} dari{" "}
                    {productsResult.data.totalPages}
                  </span>

                  {productsResult.data.page < productsResult.data.totalPages ? (
                    <Link
                      href={buildPageHref(
                        currentFilterState,
                        productsResult.data.page + 1,
                      )}
                      className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-300 bg-white px-4 text-sm font-semibold text-neutral-900 hover:bg-neutral-50"
                    >
                      Berikutnya
                    </Link>
                  ) : (
                    <span className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-200 bg-neutral-100 px-4 text-sm font-medium text-neutral-500">
                      Berikutnya
                    </span>
                  )}
                </nav>
              ) : null}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
