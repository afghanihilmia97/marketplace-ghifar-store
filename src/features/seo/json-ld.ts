import { getEnvStatus } from "@/lib/env";
import type { AvailabilityStatus } from "@/types/database";

function getSiteUrl(): string {
  return getEnvStatus().appUrl.replace(/\/$/, "");
}

export function buildOrganizationJsonLd() {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Ghifar Store",
    url: siteUrl,
    description:
      "Marketplace hyperlocal Indonesia untuk menemukan toko lokal dan produk terdekat langsung lewat WhatsApp.",
  };
}

export function buildWebsiteJsonLd() {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Ghifar Store",
    url: siteUrl,
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}/katalog?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${siteUrl}${item.path.startsWith("/") ? item.path : `/${item.path}`}`,
    })),
  };
}

function mapAvailabilityToSchema(status: AvailabilityStatus | undefined): string {
  switch (status) {
    case "in_stock":
      return "https://schema.org/InStock";
    case "low_stock":
      return "https://schema.org/LimitedAvailability";
    case "out_of_stock":
      return "https://schema.org/OutOfStock";
    case "preorder":
      return "https://schema.org/PreOrder";
    default:
      return "https://schema.org/InStock";
  }
}

export function buildProductJsonLd(input: {
  title: string;
  slug: string;
  description: string | null;
  priceIdr: number;
  imageUrls: string[];
  storeName: string;
  storeSlug: string;
  availabilityStatus?: AvailabilityStatus;
}) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.title,
    description:
      input.description ||
      `${input.title} tersedia di ${input.storeName} melalui Ghifar Store.`,
    image: input.imageUrls.length > 0 ? input.imageUrls : undefined,
    url: `${siteUrl}/produk/${input.slug}`,
    offers: {
      "@type": "Offer",
      priceCurrency: "IDR",
      price: input.priceIdr,
      availability: mapAvailabilityToSchema(input.availabilityStatus),
      url: `${siteUrl}/produk/${input.slug}`,
      seller: {
        "@type": "Organization",
        name: input.storeName,
        url: `${siteUrl}/toko/${input.storeSlug}`,
      },
    },
  };
}

export function buildLocalBusinessJsonLd(input: {
  name: string;
  slug: string;
  description: string | null;
  whatsappNumber: string | null;
  districtName: string | null;
  cityName: string | null;
  logoUrl: string | null;
}) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: input.name,
    url: `${siteUrl}/toko/${input.slug}`,
    description:
      input.description ||
      `Profil toko lokal ${input.name} di Ghifar Store.`,
    image: input.logoUrl ?? undefined,
    telephone: input.whatsappNumber ? `+${input.whatsappNumber}` : undefined,
    address:
      input.districtName || input.cityName
        ? {
            "@type": "PostalAddress",
            addressLocality: input.districtName ?? undefined,
            addressRegion: input.cityName ?? undefined,
            addressCountry: "ID",
          }
        : undefined,
  };
}
