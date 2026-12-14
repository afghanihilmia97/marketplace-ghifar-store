import Link from "next/link";
import { requireAuthenticatedUser } from "@/features/auth/queries";
import {
  confirmProductStockAction,
  deleteProductAction,
} from "@/features/seller/actions";
import { CsvImportPanel } from "@/features/seller/components/csv-import-panel";
import {
  getActiveCategories,
  getSellerProducts,
  getSellerStore,
} from "@/features/seller/queries";
import { formatIdr, getAvailabilityLabel } from "@/lib/utils";
import type { ProductStatus } from "@/types/database";

type SellerProductsPageProps = {
  searchParams: Promise<{ saved?: string }>;
};

function getProductStatusBadge(status: ProductStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case "published":
      return {
        label: "Tayang",
        className: "border-brand-200 bg-brand-50 text-brand-700",
      };
    case "draft":
      return {
        label: "Draf",
        className: "border-neutral-200 bg-neutral-100 text-neutral-700",
      };
    case "archived":
      return {
        label: "Diarsipkan",
        className: "border-neutral-200 bg-neutral-100 text-neutral-600",
      };
    case "rejected":
      return {
        label: "Ditolak",
        className: "border-red-200 bg-red-50 text-red-700",
      };
  }
}

function formatConfirmedTime(iso: string | null): string {
  if (!iso) return "Belum dikonfirmasi";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Belum dikonfirmasi";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export default async function SellerProductsPage({
  searchParams,
}: SellerProductsPageProps) {
  const params = await searchParams;
  const user = await requireAuthenticatedUser("/seller/produk");
  const store = await getSellerStore(user.id);

  if (!store) {
    return (
      <section className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          Produk & Stok Toko
        </h1>
        <p className="mt-2 text-sm text-neutral-600">
          Anda perlu membuat profil toko terlebih dahulu sebelum menambahkan produk.
        </p>
        <div className="mt-5">
          <Link
            href="/seller/toko"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
          >
            Buat Profil Toko
          </Link>
        </div>
      </section>
    );
  }

  const [products, categories] = await Promise.all([
    getSellerProducts(store.id),
    getActiveCategories(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Produk & Stok
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Kelola katalog produk {store.name} dan perbarui konfirmasi stok harian.
          </p>
        </div>

        <Link
          href="/seller/produk/baru"
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
        >
          Tambah Produk Baru
        </Link>
      </div>

      {params.saved === "1" ? (
        <div
          role="status"
          className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800"
        >
          Data produk dan stok berhasil disimpan.
        </div>
      ) : null}

      <CsvImportPanel categories={categories} />

      {products.length === 0 ? (
        <section className="rounded-2xl border border-neutral-200 bg-white p-8 text-center">
          <h2 className="text-lg font-bold text-neutral-900">
            Belum ada produk di toko Anda
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-neutral-600">
            Tambahkan produk pertama Anda lengkap dengan harga Rupiah, foto, dan status stok agar mudah ditemukan pembeli lokal.
          </p>
          <div className="mt-6">
            <Link
              href="/seller/produk/baru"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
            >
              Tambah Produk Pertama
            </Link>
          </div>
        </section>
      ) : (
        <div className="space-y-4">
          {products.map((item) => {
            const statusBadge = getProductStatusBadge(item.status);
            return (
              <article
                key={item.id}
                className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100">
                      {item.primaryImageUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={item.primaryImageUrl}
                          alt={item.title}
                          width={80}
                          height={80}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs font-medium text-neutral-500">
                          Tanpa Foto
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${statusBadge.className}`}
                        >
                          {statusBadge.label}
                        </span>
                        <span className="text-xs text-neutral-500">
                          {item.categoryName}
                        </span>
                      </div>

                      <h2 className="text-base font-bold text-neutral-900">
                        {item.title}
                      </h2>

                      <p className="text-sm font-semibold text-brand-700">
                        {formatIdr(item.priceIdr)}{" "}
                        <span className="font-normal text-neutral-500">
                          / {item.unit}
                        </span>
                      </p>

                      <p className="text-xs text-neutral-500">
                        Status stok: {getAvailabilityLabel(item.availabilityStatus)} ({item.stockQty}) | Konfirmasi terakhir: {formatConfirmedTime(item.lastConfirmedAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 border-t border-neutral-100 pt-3 lg:items-end lg:border-t-0 lg:pt-0">
                    <form
                      action={confirmProductStockAction}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <input type="hidden" name="productId" value={item.id} />
                      <label className="sr-only" htmlFor={`stock-${item.id}`}>
                        Jumlah stok {item.title}
                      </label>
                      <input
                        id={`stock-${item.id}`}
                        name="stockQty"
                        type="number"
                        min={0}
                        defaultValue={item.stockQty}
                        className="min-h-[40px] w-20 rounded-lg border border-neutral-300 bg-white px-2.5 text-sm text-neutral-900"
                      />
                      <label className="sr-only" htmlFor={`avail-${item.id}`}>
                        Status ketersediaan {item.title}
                      </label>
                      <select
                        id={`avail-${item.id}`}
                        name="availabilityStatus"
                        defaultValue={item.availabilityStatus}
                        className="min-h-[40px] rounded-lg border border-neutral-300 bg-white px-2.5 text-sm text-neutral-900"
                      >
                        <option value="in_stock">Tersedia</option>
                        <option value="low_stock">Stok Terbatas</option>
                        <option value="out_of_stock">Stok Habis</option>
                        <option value="preorder">Pre-Order</option>
                      </select>
                      <button
                        type="submit"
                        className="inline-flex min-h-[40px] items-center rounded-lg border border-brand-200 bg-brand-50 px-3 text-xs font-semibold text-brand-800 transition-colors hover:bg-brand-100"
                      >
                        Konfirmasi Stok
                      </button>
                    </form>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/seller/produk/${item.id}`}
                        className="inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-800 transition-colors hover:bg-neutral-100"
                      >
                        Edit Produk
                      </Link>
                      {store.status === "active" && item.status === "published" ? (
                        <Link
                          href={`/produk/${item.slug}`}
                          className="inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-100"
                        >
                          Lihat Publik
                        </Link>
                      ) : null}
                      <form action={deleteProductAction}>
                        <input type="hidden" name="productId" value={item.id} />
                        <button
                          type="submit"
                          className="inline-flex min-h-[40px] items-center rounded-lg border border-red-200 bg-white px-3.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
                        >
                          Hapus
                        </button>
                      </form>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
