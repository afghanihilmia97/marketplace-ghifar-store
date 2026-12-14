import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/ui/state-panels";
import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { formatIdr } from "@/lib/utils";

export const dynamic = "force-dynamic";

type CollectionPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: CollectionPageProps): Promise<Metadata> {
  const { slug } = await params;
  if (!hasSupabasePublicEnv()) return { title: "Koleksi | Ghifar Store" };
  const supabase = await createClient();
  const { data } = await supabase
    .from("collections")
    .select("title, description")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (!data) return { title: "Koleksi Tidak Ditemukan" };
  return {
    title: `${data.title} | Ghifar Store`,
    description:
      data.description ||
      `Kurasi produk lokal pilihan dalam koleksi ${data.title} di Ghifar Store.`,
  };
}

export default async function PublicCollectionPage({
  params,
}: CollectionPageProps) {
  const { slug } = await params;
  if (!hasSupabasePublicEnv()) notFound();

  const supabase = await createClient();
  const { data: collection } = await supabase
    .from("collections")
    .select("id, title, slug, description")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (!collection) notFound();

  const { data: links } = await supabase
    .from("collection_products")
    .select("product_id")
    .eq("collection_id", collection.id);

  const productIds = (links ?? []).map((l) => l.product_id);
  const { data: products } =
    productIds.length > 0
      ? await supabase
          .from("products")
          .select("id, title, slug, price_idr, unit, short_description")
          .in("id", productIds)
          .eq("status", "published")
      : { data: [] };

  const list = products ?? [];

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <section className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-wide text-brand-700">
          Koleksi Kurasi Ghifar Store
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
          {collection.title}
        </h1>
        {collection.description ? (
          <p className="mt-2 max-w-2xl text-sm text-neutral-600">
            {collection.description}
          </p>
        ) : null}
      </section>

      {list.length === 0 ? (
        <EmptyState
          title="Belum ada produk di koleksi ini"
          description="Admin sedang mengkurasi produk lokal terbaik untuk koleksi ini."
          actionLabel="Lihat Katalog Lengkap"
          actionHref="/katalog"
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {list.map((item) => (
            <Link
              key={item.id}
              href={`/produk/${item.slug}`}
              className="rounded-xl border border-neutral-200 bg-white p-5 transition-colors hover:border-brand-600"
            >
              <h2 className="text-base font-bold text-neutral-900">
                {item.title}
              </h2>
              <p className="mt-1.5 text-lg font-bold text-brand-700">
                {formatIdr(item.price_idr)}{" "}
                <span className="text-xs font-normal text-neutral-500">
                  / {item.unit}
                </span>
              </p>
              {item.short_description ? (
                <p className="mt-1.5 line-clamp-2 text-xs text-neutral-600">
                  {item.short_description}
                </p>
              ) : null}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
