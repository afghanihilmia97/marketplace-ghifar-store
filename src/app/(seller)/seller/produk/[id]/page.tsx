import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireAuthenticatedUser } from "@/features/auth/queries";
import { ProductForm } from "@/features/seller/components/product-form";
import {
  getActiveCategories,
  getSellerProductById,
  getSellerStore,
} from "@/features/seller/queries";

type EditSellerProductPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditSellerProductPage({
  params,
}: EditSellerProductPageProps) {
  const { id } = await params;
  const user = await requireAuthenticatedUser(`/seller/produk/${id}`);
  const store = await getSellerStore(user.id);

  if (!store) {
    redirect("/seller/toko");
  }

  const [product, categories] = await Promise.all([
    getSellerProductById(store.id, id),
    getActiveCategories(),
  ]);

  if (!product) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Edit Produk
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Perbarui informasi, harga, foto, atau ketersediaan stok untuk {product.title}.
          </p>
        </div>

        <Link
          href="/seller/produk"
          className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-300 bg-white px-4 text-sm font-semibold text-neutral-800 hover:bg-neutral-100"
        >
          Kembali ke Daftar Produk
        </Link>
      </div>

      <ProductForm categories={categories} product={product} />
    </div>
  );
}
