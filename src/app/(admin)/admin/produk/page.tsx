import Link from "next/link";
import {
  adminModerateProductAction,
  adminToggleProductFeaturedAction,
} from "@/features/admin/actions";
import { getAdminProducts } from "@/features/admin/queries";
import { requireAdminUser } from "@/features/auth/queries";
import { formatIdr } from "@/lib/utils";
import type { ProductStatus } from "@/types/database";

function getStatusBadge(status: ProductStatus): {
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

export default async function AdminProductsPage() {
  await requireAdminUser("/admin/produk");
  const products = await getAdminProducts();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          Moderasi Produk ({products.length})
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Tinjau produk dari seluruh toko lokal. Produk yang ditolak atau diarsipkan tidak akan tampil di katalog publik.
        </p>
      </div>

      {products.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 bg-white p-6 text-sm text-neutral-600">
          Belum ada produk yang ditambahkan oleh seller.
        </div>
      ) : (
        <div className="space-y-3">
          {products.map((product) => {
            const badge = getStatusBadge(product.status);
            return (
              <article
                key={product.id}
                className="rounded-xl border border-neutral-200 bg-white p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      <span className="text-xs text-neutral-500">
                        {product.categoryName}
                      </span>
                    </div>
                    <h2 className="text-base font-bold text-neutral-900">
                      {product.title}
                    </h2>
                    <p className="text-xs text-neutral-600">
                      Toko: <span className="font-semibold">{product.storeName}</span>{" "}
                      ({product.storeStatus}) | {formatIdr(product.priceIdr)} / {product.unit}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {product.status !== "published" ? (
                      <form action={adminModerateProductAction}>
                        <input type="hidden" name="productId" value={product.id} />
                        <input type="hidden" name="status" value="published" />
                        <button
                          type="submit"
                          className="inline-flex min-h-[40px] items-center rounded-lg bg-brand-600 px-3.5 text-xs font-semibold text-white hover:bg-brand-700"
                        >
                          Tayangkan
                        </button>
                      </form>
                    ) : null}

                    {product.status !== "rejected" ? (
                      <form action={adminModerateProductAction}>
                        <input type="hidden" name="productId" value={product.id} />
                        <input type="hidden" name="status" value="rejected" />
                        <button
                          type="submit"
                          className="inline-flex min-h-[40px] items-center rounded-lg border border-red-200 bg-white px-3.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          Tolak Produk
                        </button>
                      </form>
                    ) : null}

                    <form action={adminToggleProductFeaturedAction}>
                      <input type="hidden" name="productId" value={product.id} />
                      <input
                        type="hidden"
                        name="nextFeatured"
                        value={product.isFeatured ? "false" : "true"}
                      />
                      <button
                        type="submit"
                        className="inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
                      >
                        {product.isFeatured
                          ? "Hapus Unggulan"
                          : "Jadikan Unggulan"}
                      </button>
                    </form>

                    {product.status === "published" &&
                    product.storeStatus === "active" ? (
                      <Link
                        href={`/produk/${product.slug}`}
                        className="inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-100"
                      >
                        Lihat Publik
                      </Link>
                    ) : null}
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
