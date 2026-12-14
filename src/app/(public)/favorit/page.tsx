import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/ui/state-panels";
import { getCurrentUserProfile } from "@/features/auth/queries";
import { formatIdr } from "@/lib/utils";
import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Produk Favorit | Ghifar Store",
  robots: { index: false, follow: false },
};

export default async function FavoritesPage() {
  const user = await getCurrentUserProfile();

  if (!user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <EmptyState
          title="Masuk untuk melihat Produk Favorit"
          description="Simpan produk dari toko lokal sekitar agar mudah dibandingkan dan dihubungi lewat WhatsApp kapan saja."
          actionLabel="Masuk ke Akun"
          actionHref="/masuk?next=%2Ffavorit"
        />
      </div>
    );
  }

  let items: Array<{
    id: string;
    productId: string;
    title: string;
    slug: string;
    priceIdr: number;
    unit: string;
    storeName: string;
    storeSlug: string;
  }> = [];

  if (hasSupabasePublicEnv()) {
    const supabase = await createClient();
    const { data: favRows } = await supabase
      .from("favorites")
      .select("id, product_id")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    const productIds = (favRows ?? []).map((f) => f.product_id);
    if (productIds.length > 0) {
      const { data: prodRows } = await supabase
        .from("products")
        .select("id, title, slug, price_idr, unit, store_id")
        .in("id", productIds)
        .eq("status", "published");

      const storeIds = Array.from(
        new Set((prodRows ?? []).map((p) => p.store_id)),
      );
      const { data: storeRows } =
        storeIds.length > 0
          ? await supabase
              .from("stores")
              .select("id, name, slug")
              .in("id", storeIds)
          : { data: [] };

      const storeMap = new Map(
        (storeRows ?? []).map((s) => [s.id, { name: s.name, slug: s.slug }]),
      );
      const prodMap = new Map((prodRows ?? []).map((p) => [p.id, p]));

      items = (favRows ?? [])
        .map((fav) => {
          const prod = prodMap.get(fav.product_id);
          if (!prod) return null;
          const store = storeMap.get(prod.store_id);
          return {
            id: fav.id,
            productId: prod.id,
            title: prod.title,
            slug: prod.slug,
            priceIdr: prod.price_idr,
            unit: prod.unit,
            storeName: store?.name ?? "Toko Lokal",
            storeSlug: store?.slug ?? "",
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          Produk Favorit ({items.length})
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Daftar produk lokal yang Anda simpan untuk dihubungi nanti.
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="Belum ada produk favorit"
          description="Klik tombol Simpan Favorit pada halaman detail produk untuk menyimpannya di sini."
          actionLabel="Jelajahi Katalog"
          actionHref="/katalog"
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-neutral-200 bg-white p-5 space-y-2"
            >
              <Link
                href={`/produk/${item.slug}`}
                className="block text-base font-bold text-neutral-900 hover:text-brand-700 hover:underline"
              >
                {item.title}
              </Link>
              <p className="text-lg font-bold text-brand-700">
                {formatIdr(item.priceIdr)}{" "}
                <span className="text-xs font-normal text-neutral-500">
                  / {item.unit}
                </span>
              </p>
              {item.storeSlug ? (
                <p className="text-xs text-neutral-600">
                  Toko:{" "}
                  <Link
                    href={`/toko/${item.storeSlug}`}
                    className="font-semibold text-neutral-900 hover:underline"
                  >
                    {item.storeName}
                  </Link>
                </p>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
