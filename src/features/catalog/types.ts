import type { AvailabilityStatus } from "@/types/database";

export type DataErrorCode = "UNCONFIGURED" | "QUERY_ERROR";

export type DataResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: DataErrorCode; message: string };

export interface PublicCategory {
  id: string;
  parent_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  sort_order: number;
}

export interface PublicDistrict {
  id: string;
  city_name: string;
  city_slug: string;
  province_name: string;
  name: string;
  slug: string;
  is_pilot: boolean;
}

export interface PublicStore {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  banner_url: string | null;
  whatsapp_number: string | null;
  is_verified: boolean;
  is_open_now: boolean;
  fulfillment_options?: string[];
  district_name: string | null;
  city_name: string | null;
  created_at: string;
}

export interface PublicProductImage {
  id: string;
  url: string;
  alt_text: string | null;
  sort_order: number;
  is_primary: boolean;
}

export interface PublicProductAvailability {
  stock_qty: number;
  status: AvailabilityStatus;
  last_confirmed_at: string;
}

export interface PublicProductCard {
  id: string;
  title: string;
  slug: string;
  short_description: string | null;
  price_idr: number;
  compare_at_price_idr: number | null;
  unit: string;
  created_at: string;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  store: {
    id: string;
    name: string;
    slug: string;
    whatsapp_number: string | null;
    is_verified: boolean;
    is_open_now: boolean;
    fulfillment_options?: string[];
    district_name: string | null;
    city_name: string | null;
  };
  availability: PublicProductAvailability | null;
  primaryImage: PublicProductImage | null;
}

export interface PublicReview {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface PublicProductDetail extends PublicProductCard {
  description: string | null;
  images: PublicProductImage[];
  reviews: PublicReview[];
  averageRating: number | null;
  reviewCount: number;
}

export type CatalogSortOption = "terbaru" | "termurah" | "termahal";

export interface CatalogQueryParams {
  q?: string;
  kategori?: string;
  lokasi?: string;
  buka?: boolean;
  urut?: CatalogSortOption;
  halaman?: number;
  pageSize?: number;
}

export interface CatalogPageData {
  products: PublicProductCard[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface StoreDetailData {
  store: PublicStore;
  products: PublicProductCard[];
  totalProducts: number;
}
