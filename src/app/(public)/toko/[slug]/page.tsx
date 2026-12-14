import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState, ErrorState } from "@/components/ui/state-panels";
import { ShareWhatsAppButton } from "@/components/ui/share-whatsapp-button";
import { WhatsAppButton } from "@/components/ui/whatsapp-button";
import { PageViewTracker } from "@/features/analytics/components/page-view-tracker";
import { getCurrentUserProfile } from "@/features/auth/queries";
import { ProductCard } from "@/features/catalog/components/product-card";
import { getActiveCategories, getStoreBySlug } from "@/features/catalog/queries";
import { ReportDialogButton } from "@/features/reports/components/report-dialog-button";
import { JsonLdScript } from "@/features/seo/components/json-ld-script";
import {
  buildBreadcrumbJsonLd,
  buildLocalBusinessJsonLd,
} from "@/features/seo/json-ld";
import { evaluateWibOperatingHours } from "@/lib/operating-hours";
import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import {
  formatStoreLocation,
  getFulfillmentLabel,
  getInitials,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

interface StoreProfilePageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function readSingleParam(value: string | string[] | undefined): string {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) return value[0]?.trim() ?? "";
  return "";
}

export async function generateMetadata({
  params,
}: StoreProfilePageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await getStoreBySlug(slug);
  if (!result.ok || !result.data) {
    return { title: "Profil Toko" };
  }
  return {
    title: result.data.store.name,
    description:
      result.data.store.description ||
      `Lihat produk dan kontak WhatsApp resmi ${result.data.store.name} di Ghifar Store.`,
  };
}

export default async function StoreProfilePage({
  params,
  searchParams,
}: StoreProfilePageProps) {
  const { slug } = await params;
  const resolvedSearch = await searchParams;
  const q = readSingleParam(resolvedSearch.q);
  const kategori = readSingleParam(resolvedSearch.kategori);

  const [storeResult, categoriesResult, currentUser] = await Promise.all([
    getStoreBySlug(slug, {
      q: q || undefined,
      kategori: kategori || undefined,
    }),
    getActiveCategories(),
    getCurrentUserProfile(),
  ]);

  if (!storeResult.ok) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <ErrorState
          title="Profil toko belum dapat dimuat"
          message={storeResult.message}
          code={storeResult.code}
        />
        <div className="mt-6">
          <Link
            href="/katalog"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-300 bg-white px-4 text-sm font-semibold text-neutral-900 hover:bg-neutral-50"
          >
            Kembali ke Katalog
          </Link>
        </div>
      </div>
    );
  }

  const storeData = storeResult.data;
  if (!storeData) {
    notFound();
  }

  const { store, products, totalProducts } = storeData;

  let fulfillmentLabels: string[] = [];
  let operatingSchedule: ReturnType<typeof evaluateWibOperatingHours> = {
    isOpenNowBySchedule: null,
    todayHoursText: null,
    schedule: [],
  };
  if (hasSupabasePublicEnv()) {
    const supabase = await createClient();
    const { data: extraStore } = await supabase
      .from("stores")
      .select("fulfillment_options, operating_hours")
      .eq("id", store.id)
      .maybeSingle();
    if (Array.isArray(extraStore?.fulfillment_options)) {
      fulfillmentLabels = extraStore.fulfillment_options
        .map(getFulfillmentLabel)
        .filter((l): l is string => Boolean(l));
    }
    operatingSchedule = evaluateWibOperatingHours(extraStore?.operating_hours);
  }
  const location = formatStoreLocation(store.district_name, store.city_name);
  const categories = categoriesResult.ok
    ? categoriesResult.data.filter((c) => c.parent_id === null)
    : [];
  const hasFilter = Boolean(q || kategori);

  const whatsappMessage = `Halo ${store.name}, saya menemukan profil toko Anda di Ghifar Store dan ingin bertanya mengenai produk yang tersedia.`;

  const storeJsonLd = buildLocalBusinessJsonLd({
    name: store.name,
    slug: store.slug,
    description: store.description,
    whatsappNumber: store.whatsapp_number,
    districtName: store.district_name,
    cityName: store.city_name,
    logoUrl: store.logo_url,
  });

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Beranda", path: "/" },
    { name: "Katalog", path: "/katalog" },
    { name: store.name, path: `/toko/${store.slug}` },
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-10">
      <JsonLdScript data={storeJsonLd} />
      <JsonLdScript data={breadcrumbJsonLd} />
      <PageViewTracker
        eventType="store_view"
        storeId={store.id}
        source="store_profile"
      />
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
              href="/katalog"
              className="hover:text-brand-700 hover:underline"
            >
              Katalog
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li
            aria-current="page"
            className="truncate font-medium text-neutral-900"
          >
            {store.name}
          </li>
        </ol>
      </nav>

      {/* Header Profil Toko */}
      <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        {store.banner_url ? (
          <div className="relative h-40 w-full bg-neutral-100 sm:h-52">
            <Image
              src={store.banner_url}
              alt={`Banner toko ${store.name}`}
              fill
              priority
              unoptimized
              sizes="(max-width: 1200px) 100vw, 1152px"
              className="object-cover"
            />
          </div>
        ) : (
          <div
            aria-hidden="true"
            className="h-24 w-full bg-brand-50 sm:h-28"
          />
        )}

        <div className="p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              {store.logo_url ? (
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-neutral-200 bg-white sm:h-20 sm:w-20">
                  <Image
                    src={store.logo_url}
                    alt={`Logo ${store.name}`}
                    fill
                    unoptimized
                    sizes="80px"
                    className="object-cover"
                  />
                </div>
              ) : (
                <div
                  aria-hidden="true"
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-lg font-bold text-white sm:h-20 sm:w-20"
                >
                  {getInitials(store.name)}
                </div>
              )}

              <div className="min-w-0">
                <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
                  {store.name}
                </h1>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-neutral-600">
                  <span>{location ?? "Lokasi belum dicantumkan"}</span>
                  <span className="tabular-nums font-medium text-neutral-800">
                    {totalProducts} produk aktif
                  </span>
                </div>
                {store.description ? (
                  <p className="mt-3 max-w-2xl text-sm leading-relaxed text-neutral-700">
                    {store.description}
                  </p>
                ) : null}
                {operatingSchedule.todayHoursText ? (
                  <p className="mt-2 text-xs font-medium text-neutral-700">
                    Jam Hari Ini: {operatingSchedule.todayHoursText}
                    {operatingSchedule.isOpenNowBySchedule !== null
                      ? operatingSchedule.isOpenNowBySchedule
                        ? " (Dalam Jam Buka)"
                        : " (Di Luar Jam Buka)"
                      : ""}
                  </p>
                ) : null}
                {fulfillmentLabels.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {fulfillmentLabels.map((label) => (
                      <span
                        key={label}
                        className="rounded-md border border-neutral-200 bg-canvas px-2.5 py-1 text-xs font-medium text-neutral-700"
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
              <WhatsAppButton
                phone={store.whatsapp_number}
                message={whatsappMessage}
                label="Hubungi Toko via WhatsApp"
                storeId={store.id}
                source="store_profile"
                className="w-full sm:w-auto"
              />
              <ShareWhatsAppButton
                title={store.name}
                shareText={`Kunjungi katalog toko lokal ${store.name} di Ghifar Store`}
                path={`/toko/${store.slug}`}
              />
              <ReportDialogButton
                targetType="store"
                targetId={store.id}
                targetName={store.name}
                isAuthenticated={Boolean(currentUser)}
                returnPath={`/toko/${store.slug}`}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Jadwal Jam Operasional & Cetak Katalog */}
      {operatingSchedule.schedule.length > 0 ? (
        <section className="rounded-2xl border border-neutral-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-neutral-900">
              Jadwal Jam Operasional (WIB)
            </h2>
            <Link
              href={`/toko/${store.slug}/cetak`}
              className="inline-flex min-h-[38px] items-center rounded-lg border border-neutral-300 bg-white px-3 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
            >
              Lihat QR Code & Katalog PDF
            </Link>
          </div>
          <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
            {operatingSchedule.schedule.map((day) => (
              <div
                key={day.key}
                className={`flex items-center justify-between rounded-lg border px-3 py-2 ${
                  day.isToday
                    ? "border-brand-300 bg-brand-50 font-semibold text-brand-900"
                    : "border-neutral-200 bg-canvas text-neutral-700"
                }`}
              >
                <dt>{day.label}</dt>
                <dd>{day.hoursText}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      {/* Filter Produk di Toko */}
      <section aria-labelledby="store-products-heading" className="space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="store-products-heading"
              className="text-xl font-bold tracking-tight text-neutral-900"
            >
              Produk dari {store.name}
            </h2>
            <p className="mt-1 text-sm text-neutral-600">
              Cari produk yang tersedia langsung di toko ini.
            </p>
          </div>

          <form
            action={`/toko/${store.slug}`}
            method="GET"
            className="flex flex-col gap-2.5 sm:flex-row"
          >
            <label htmlFor="store-search" className="sr-only">
              Cari di toko ini
            </label>
            <input
              id="store-search"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Cari produk di toko ini..."
              className="min-h-[44px] rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 placeholder:text-neutral-500"
            />
            {categories.length > 0 ? (
              <>
                <label htmlFor="store-category" className="sr-only">
                  Filter kategori di toko
                </label>
                <select
                  id="store-category"
                  name="kategori"
                  defaultValue={kategori}
                  className="min-h-[44px] rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900"
                >
                  <option value="">Semua Kategori</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </>
            ) : null}
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Cari
            </button>
          </form>
        </div>

        {products.length === 0 ? (
          <EmptyState
            title={
              hasFilter
                ? "Produk tidak ditemukan di toko ini"
                : "Toko ini belum memublikasikan produk"
            }
            description={
              hasFilter
                ? "Coba reset kata kunci pencarian atau pilih kategori lain."
                : "Silakan hubungi toko lewat WhatsApp untuk menanyakan ketersediaan layanan atau produk."
            }
            actionLabel={hasFilter ? "Tampilkan Semua Produk Toko" : undefined}
            actionHref={hasFilter ? `/toko/${store.slug}` : undefined}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
