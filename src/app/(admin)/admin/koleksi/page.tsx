import Link from "next/link";
import { getAdminProducts } from "@/features/admin/queries";
import { requireAdminUser } from "@/features/auth/queries";
import { addProductToCollectionAction } from "@/features/collections/actions";
import { CreateCollectionForm } from "@/features/collections/components/create-collection-form";
import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export default async function AdminCollectionsPage() {
  await requireAdminUser("/admin/koleksi");
  const products = await getAdminProducts();
  const publishedProducts = products.filter((p) => p.status === "published");

  let collections: Array<{
    id: string;
    title: string;
    slug: string;
    description: string | null;
    is_active: boolean;
  }> = [];

  if (hasSupabasePublicEnv()) {
    try {
      const supabase = await createClient();
      const { data } = await supabase
        .from("collections")
        .select("id, title, slug, description, is_active")
        .order("created_at", { ascending: false });
      collections = data ?? [];
    } catch {
      collections = [];
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          Kurasi Koleksi Tematik ({collections.length})
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Buat halaman etalase musiman atau rekomendasi komunitas lokal tanpa perlu ubah kode.
        </p>
      </div>

      <CreateCollectionForm />

      <section className="space-y-3">
        {collections.length === 0 ? (
          <div className="rounded-xl border border-neutral-200 bg-white p-5 text-sm text-neutral-600">
            Belum ada koleksi tematik yang dibuat.
          </div>
        ) : (
          collections.map((col) => (
            <article
              key={col.id}
              className="rounded-xl border border-neutral-200 bg-white p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-neutral-900">
                    {col.title}
                  </h2>
                  {col.description ? (
                    <p className="text-xs text-neutral-600">{col.description}</p>
                  ) : null}
                </div>
                <Link
                  href={`/koleksi/${col.slug}`}
                  className="inline-flex min-h-[38px] items-center rounded-lg border border-neutral-300 bg-white px-3 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
                >
                  Buka Halaman Publik
                </Link>
              </div>

              {publishedProducts.length > 0 ? (
                <form
                  action={addProductToCollectionAction}
                  className="flex flex-wrap items-center gap-2 border-t border-neutral-100 pt-3"
                >
                  <input type="hidden" name="collectionId" value={col.id} />
                  <label className="sr-only" htmlFor={`col-prod-${col.id}`}>
                    Pilih produk untuk {col.title}
                  </label>
                  <select
                    id={`col-prod-${col.id}`}
                    name="productId"
                    className="min-h-[40px] flex-1 rounded-lg border border-neutral-300 bg-white px-3 text-xs text-neutral-900"
                  >
                    {publishedProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.storeName})
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="inline-flex min-h-[40px] items-center rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700"
                  >
                    Tambahkan Produk
                  </button>
                </form>
              ) : null}
            </article>
          ))
        )}
      </section>
    </div>
  );
}
