import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/ui/state-panels";
import { ProductCard } from "@/features/catalog/components/product-card";
import { StoreCard } from "@/features/catalog/components/store-card";
import { getCatalogProducts } from "@/features/catalog/queries";
import type { PublicStore } from "@/features/catalog/types";
import { JsonLdScript } from "@/features/seo/components/json-ld-script";
import { buildBreadcrumbJsonLd } from "@/features/seo/json-ld";
import { getEnvStatus, hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type DistrictSeoPageProps = {
  params: Promise<{ city: string; district: string }>;
};

async function getDistrictBySlugs(citySlug: string, districtSlug: string) {
  if (!hasSupabasePublicEnv()) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("districts")
    .select(
      "id, city_name, city_slug, province_name, name, slug, seo_title, seo_description",
    )
    .eq("city_slug", citySlug)
    .eq("slug", districtSlug)
    .eq("is_active", true)
    .maybeSingle();
  return data;
}

async function getStoresInDistrict(
  districtId: string,
  districtName: string,
  cityName: string,
): Promise<PublicStore[]> {
  if (!hasSupabasePublicEnv()) return [];
  const supabase = await createClient();
  const { data: locRows } = await supabase
    .from("store_locations")
    .select("store_id")
    .eq("district_id", districtId);

  const storeIds = Array.from(new Set((locRows ?? []).map((r) => r.store_id)));
  if (storeIds.length === 0) return [];

  const { data: storeRows } = await supabase
    .from("stores")
    .select(
      "id, name, slug, description, logo_url, banner_url, whatsapp_number, is_verified, is_open_now, created_at",
    )
    .eq("status", "active")
    .in("id", storeIds)
    .order("is_verified", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(24);

  return (storeRows ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    slug: s.slug,
    description: s.description,
    logo_url: s.logo_url,
    banner_url: s.banner_url,
    whatsapp_number: s.whatsapp_number,
    is_verified: s.is_verified,
    is_open_now: s.is_open_now,
    district_name: districtName,
    city_name: cityName,
    created_at: s.created_at,
  }));
}

export async function generateMetadata({
  params,
}: DistrictSeoPageProps): Promise<Metadata> {
  const { city, district } = await params;
  const row = await getDistrictBySlugs(city, district);

  if (!row) {
    return {
      title: "Wilayah Tidak Ditemukan",
      robots: { index: false, follow: false },
    };
  }

  const catalogRes = await getCatalogProducts({
    lokasi: row.slug,
    halaman: 1,
    pageSize: 1,
  });
  const hasContent = catalogRes.ok && catalogRes.data.totalCount > 0;
  const siteUrl = getEnvStatus().appUrl.replace(/\/$/, "");
  const canonicalUrl = `${siteUrl}/lokasi/${row.city_slug}/${row.slug}`;

  return {
    title:
      row.seo_title ||
      `Toko & Produk di Kecamatan ${row.name}, ${row.city_name}`,
    description:
      row.seo_description ||
      `Temukan toko lokal dan produk terbaru di Kecamatan ${row.name}, ${row.city_name} melalui Ghifar Store.`,
    alternates: { canonical: canonicalUrl },
    // Cegah pengindeksan halaman kosong/thin content (PRD bagian 2)
    robots: hasContent
      ? { index: true, follow: true }
      : { index: false, follow: true },
  };
}

export default async function DistrictSeoPage({ params }: DistrictSeoPageProps) {
  const { city, district } = await params;
  const row = await getDistrictBySlugs(city, district);

  if (!row) {
    notFound();
  }

  const [catalogRes, localStores] = await Promise.all([
    getCatalogProducts({
      lokasi: row.slug,
      halaman: 1,
      pageSize: 12,
    }),
    getStoresInDistrict(row.id, row.name, row.city_name),
  ]);

  const products = catalogRes.ok ? catalogRes.data.products : [];

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Beranda", path: "/" },
    { name: "Dekat Saya", path: "/dekat-saya" },
    {
      name: `${row.name}, ${row.city_name}`,
      path: `/lokasi/${row.city_slug}/${row.slug}`,
    },
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-6 sm:px-6 sm:py-10">
      <JsonLdScript data={breadcrumbJsonLd} />

      <nav aria-label="Breadcrumb" className="text-sm text-neutral-600">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/" className="hover:text-brand-700 hover:underline">
              Beranda
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href="/dekat-saya"
              className="hover:text-brand-700 hover:underline"
            >
              Dekat Saya
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-medium text-neutral-900">
            {row.name}, {row.city_name}
          </li>
        </ol>
      </nav>

      <section className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
          Toko & Produk Lokal di {row.name}, {row.city_name}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-600">
          {row.seo_description ||
            `Jelajahi toko aktif dan produk tersedia di sekitar Kecamatan ${row.name}, ${row.city_name}, ${row.province_name}. Hubungi penjual langsung lewat WhatsApp tanpa perantara.`}
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href={`/katalog?lokasi=${encodeURIComponent(row.slug)}`}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Filter di Katalog
          </Link>
          <Link
            href="/dekat-saya"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-300 bg-white px-4 text-sm font-semibold text-neutral-800 hover:bg-neutral-100"
          >
            Buka Peta Ghifar Near You
          </Link>
        </div>
      </section>

      {localStores.length > 0 ? (
        <section aria-labelledby="local-stores-heading" className="space-y-4">
          <h2
            id="local-stores-heading"
            className="text-lg font-bold text-neutral-900"
          >
            Toko Aktif di {row.name} ({localStores.length})
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {localStores.map((store) => (
              <StoreCard key={store.id} store={store} />
            ))}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="local-products-heading" className="space-y-4">
        <h2
          id="local-products-heading"
          className="text-lg font-bold text-neutral-900"
        >
          Produk Tersedia di {row.name} ({products.length})
        </h2>

        {products.length === 0 ? (
          <EmptyState
            title={`Belum ada produk di Kecamatan ${row.name}`}
            description="Punya usaha atau toko di wilayah ini? Buka toko gratis dan jadilah penjual pertama di kecamatan Anda."
            actionLabel="Buka Toko Gratis"
            actionHref="/daftar"
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
