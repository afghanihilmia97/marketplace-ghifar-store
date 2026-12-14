import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState, ErrorState } from "@/components/ui/state-panels";
import { ShareWhatsAppButton } from "@/components/ui/share-whatsapp-button";
import { WhatsAppButton } from "@/components/ui/whatsapp-button";
import { PageViewTracker } from "@/features/analytics/components/page-view-tracker";
import { getCurrentUserProfile } from "@/features/auth/queries";
import { ProductCard } from "@/features/catalog/components/product-card";
import { ProductGallery } from "@/features/catalog/components/product-gallery";
import {
  getProductBySlug,
  getRelatedProducts,
} from "@/features/catalog/queries";
import { FavoriteButton } from "@/features/favorites/components/favorite-button";
import { ReportDialogButton } from "@/features/reports/components/report-dialog-button";
import { ReviewForm } from "@/features/reviews/components/review-form";
import { JsonLdScript } from "@/features/seo/components/json-ld-script";
import {
  buildBreadcrumbJsonLd,
  buildProductJsonLd,
} from "@/features/seo/json-ld";
import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import {
  formatIdr,
  formatStoreLocation,
  getAvailabilityLabel,
  getFulfillmentLabel,
  getInitials,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await getProductBySlug(slug);
  if (!result.ok || !result.data) {
    return { title: "Detail Produk" };
  }
  return {
    title: result.data.title,
    description:
      result.data.short_description ||
      `${result.data.title} oleh ${result.data.store.name} di Ghifar Store.`,
  };
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { slug } = await params;
  const productResult = await getProductBySlug(slug);

  if (!productResult.ok) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <ErrorState
          title="Detail produk belum dapat dimuat"
          message={productResult.message}
          code={productResult.code}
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

  const product = productResult.data;
  if (!product) {
    notFound();
  }

  const [relatedResult, currentUser] = await Promise.all([
    getRelatedProducts(product.category.id, product.id, 4),
    getCurrentUserProfile(),
  ]);

  let isFavorited = false;
  let storeFulfillment: string[] = [];
  if (hasSupabasePublicEnv()) {
    const supabase = await createClient();
    const [favRes, storeExtraRes] = await Promise.all([
      currentUser
        ? supabase
            .from("favorites")
            .select("id")
            .eq("user_id", currentUser.id)
            .eq("product_id", product.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from("stores")
        .select("fulfillment_options")
        .eq("id", product.store.id)
        .maybeSingle(),
    ]);
    isFavorited = Boolean(favRes.data);
    storeFulfillment = Array.isArray(storeExtraRes.data?.fulfillment_options)
      ? storeExtraRes.data.fulfillment_options
      : [];
  }
  const fulfillmentLabels = storeFulfillment
    .map(getFulfillmentLabel)
    .filter((label): label is string => Boolean(label));

  const storeLocation = formatStoreLocation(
    product.store.district_name,
    product.store.city_name,
  );
  const availabilityLabel = product.availability
    ? getAvailabilityLabel(product.availability.status)
    : "Konfirmasi ke Toko";

  const hasDiscount =
    product.compare_at_price_idr !== null &&
    product.compare_at_price_idr > product.price_idr;

  const discountPercent =
    hasDiscount && product.compare_at_price_idr
      ? Math.round(
          ((product.compare_at_price_idr - product.price_idr) /
            product.compare_at_price_idr) *
            100,
        )
      : null;

  const whatsappMessage = `Halo ${product.store.name}, saya tertarik dengan produk "${product.title}" (${formatIdr(product.price_idr)}) di Ghifar Store. Apakah masih tersedia?`;

  const productJsonLd = buildProductJsonLd({
    title: product.title,
    slug: product.slug,
    description: product.short_description ?? product.description,
    priceIdr: product.price_idr,
    imageUrls: product.images.map((img) => img.url),
    storeName: product.store.name,
    storeSlug: product.store.slug,
    availabilityStatus: product.availability?.status,
  });

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Beranda", path: "/" },
    { name: "Katalog", path: "/katalog" },
    { name: product.title, path: `/produk/${product.slug}` },
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-6 sm:px-6 sm:py-10">
      <JsonLdScript data={productJsonLd} />
      <JsonLdScript data={breadcrumbJsonLd} />
      <PageViewTracker
        eventType="product_view"
        storeId={product.store.id}
        productId={product.id}
        source="product_detail"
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
          <li>
            <Link
              href={`/katalog?kategori=${encodeURIComponent(product.category.slug)}`}
              className="hover:text-brand-700 hover:underline"
            >
              {product.category.name}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li
            aria-current="page"
            className="truncate font-medium text-neutral-900"
          >
            {product.title}
          </li>
        </ol>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
        <ProductGallery title={product.title} images={product.images} />

        <div className="space-y-6">
          <div className="rounded-xl border border-neutral-200 bg-white p-6">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
              <Link
                href={`/katalog?kategori=${encodeURIComponent(product.category.slug)}`}
                className="rounded-md bg-brand-50 px-2.5 py-1 text-brand-700 hover:bg-brand-100"
              >
                {product.category.name}
              </Link>
              <span className="rounded-md bg-neutral-100 px-2.5 py-1 text-neutral-700">
                {availabilityLabel}
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-bold leading-snug tracking-tight text-neutral-900 sm:text-3xl">
              {product.title}
            </h1>

            {product.averageRating !== null ? (
              <p className="mt-2 text-sm text-neutral-700">
                Rating{" "}
                <span className="font-semibold tabular-nums text-neutral-900">
                  {product.averageRating} / 5
                </span>{" "}
                ({product.reviewCount} ulasan terverifikasi)
              </p>
            ) : null}

            <div className="mt-5 border-t border-neutral-100 pt-5">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <p className="text-3xl font-bold tabular-nums text-neutral-900">
                  {formatIdr(product.price_idr)}
                </p>
                {hasDiscount && product.compare_at_price_idr !== null ? (
                  <>
                    <p className="text-sm tabular-nums text-neutral-500 line-through">
                      {formatIdr(product.compare_at_price_idr)}
                    </p>
                    {discountPercent ? (
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                        Hemat {discountPercent}%
                      </span>
                    ) : null}
                  </>
                ) : null}
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-canvas p-3.5 text-xs">
                <div>
                  <dt className="text-neutral-600">Ketersediaan</dt>
                  <dd className="mt-0.5 font-semibold text-neutral-900">
                    {product.availability
                      ? `${availabilityLabel} (${product.availability.stock_qty} ${product.unit})`
                      : "Konfirmasi via WhatsApp"}
                  </dd>
                </div>
                <div>
                  <dt className="text-neutral-600">Lokasi Toko</dt>
                  <dd className="mt-0.5 font-semibold text-neutral-900">
                    {storeLocation ?? "Belum dicantumkan"}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <WhatsAppButton
                  phone={product.store.whatsapp_number}
                  message={whatsappMessage}
                  label="Tanya / Pesan via WhatsApp"
                  storeId={product.store.id}
                  productId={product.id}
                  source="product_detail"
                  className="flex-1"
                />
                <Link
                  href={`/toko/${product.store.slug}`}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-neutral-300 bg-white px-4 text-sm font-semibold text-neutral-900 transition-colors hover:bg-neutral-50"
                >
                  Lihat Profil Toko
                </Link>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 pt-4">
                <FavoriteButton
                  productId={product.id}
                  initialFavorited={isFavorited}
                  isAuthenticated={Boolean(currentUser)}
                />
                <ShareWhatsAppButton
                  title={product.title}
                  shareText={`Lihat ${product.title} (${formatIdr(product.price_idr)}) di ${product.store.name} - Ghifar Store`}
                  path={`/produk/${product.slug}`}
                />
                <ReportDialogButton
                  targetType="product"
                  targetId={product.id}
                  targetName={product.title}
                  isAuthenticated={Boolean(currentUser)}
                  returnPath={`/produk/${product.slug}`}
                />
              </div>

              {fulfillmentLabels.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-neutral-100 pt-3">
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

          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  aria-hidden="true"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-sm font-bold text-brand-700"
                >
                  {getInitials(product.store.name)}
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-neutral-600">Dijual oleh</p>
                  <Link
                    href={`/toko/${product.store.slug}`}
                    className="block truncate text-sm font-bold text-neutral-900 hover:text-brand-700 hover:underline"
                  >
                    {product.store.name}
                  </Link>
                  {storeLocation ? (
                    <p className="truncate text-xs text-neutral-600">
                      {storeLocation}
                    </p>
                  ) : null}
                </div>
              </div>
              <Link
                href={`/toko/${product.store.slug}`}
                className="inline-flex min-h-[44px] shrink-0 items-center rounded-lg border border-neutral-300 px-3.5 text-xs font-semibold text-neutral-900 hover:bg-neutral-50"
              >
                Buka Toko
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Deskripsi Produk */}
      <section
        aria-labelledby="product-description-heading"
        className="rounded-xl border border-neutral-200 bg-white p-6"
      >
        <h2
          id="product-description-heading"
          className="text-lg font-bold text-neutral-900"
        >
          Deskripsi Produk
        </h2>
        {product.description || product.short_description ? (
          <div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-neutral-700">
            {product.description || product.short_description}
          </div>
        ) : (
          <p className="mt-3 text-sm text-neutral-600">
            Penjual belum menambahkan deskripsi rinci untuk produk ini.
          </p>
        )}
      </section>

      {/* Ulasan Pembeli */}
      <section aria-labelledby="product-reviews-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="product-reviews-heading"
            className="text-lg font-bold text-neutral-900"
          >
            Ulasan Pembeli ({product.reviewCount})
          </h2>
        </div>

        <ReviewForm
          productId={product.id}
          storeId={product.store.id}
          productSlug={product.slug}
          isAuthenticated={Boolean(currentUser)}
        />

        {product.reviews.length === 0 ? (
          <EmptyState
            title="Belum ada ulasan"
            description="Ulasan dari pembeli terverifikasi akan tampil di sini setelah transaksi selesai."
          />
        ) : (
          <ul className="space-y-3">
            {product.reviews.map((review) => (
              <li
                key={review.id}
                className="rounded-xl border border-neutral-200 bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-neutral-900">
                    Pembeli Terverifikasi
                  </span>
                  <span className="tabular-nums text-neutral-600">
                    Rating {review.rating} / 5
                  </span>
                </div>
                {review.comment ? (
                  <p className="mt-2 text-sm leading-relaxed text-neutral-700">
                    {review.comment}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Produk Serupa */}
      {relatedResult.ok && relatedResult.data.length > 0 ? (
        <section aria-labelledby="related-products-heading" className="space-y-4">
          <h2
            id="related-products-heading"
            className="text-lg font-bold text-neutral-900"
          >
            Produk Serupa di {product.category.name}
          </h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {relatedResult.data.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Sticky Bar WhatsApp Khusus Mobile */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-200 bg-white px-4 py-3 shadow-md md:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs text-neutral-500">{product.title}</p>
            <p className="text-base font-bold text-brand-700">
              {formatIdr(product.price_idr)}
            </p>
          </div>
          <WhatsAppButton
            phone={product.store.whatsapp_number}
            message={whatsappMessage}
            label="Chat WhatsApp"
            storeId={product.store.id}
            productId={product.id}
            source="product_mobile_sticky"
            className="shrink-0 px-4 text-xs"
          />
        </div>
      </div>
    </div>
  );
}
