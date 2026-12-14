import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAuthenticatedUser } from "@/features/auth/queries";
import { ProductForm } from "@/features/seller/components/product-form";
import {
  getActiveCategories,
  getSellerStore,
} from "@/features/seller/queries";

export default async function NewSellerProductPage() {
  const user = await requireAuthenticatedUser("/seller/produk/baru");
  const [store, categories] = await Promise.all([
    getSellerStore(user.id),
    getActiveCategories(),
  ]);

  if (!store) {
    redirect("/seller/toko");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Tambah Produk Baru
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Isi detail produk untuk toko {store.name}.
          </p>
        </div>

        <Link
          href="/seller/produk"
          className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-300 bg-white px-4 text-sm font-semibold text-neutral-800 hover:bg-neutral-100"
        >
          Kembali ke Daftar Produk
        </Link>
      </div>

      <ProductForm categories={categories} />
    </div>
  );
}
