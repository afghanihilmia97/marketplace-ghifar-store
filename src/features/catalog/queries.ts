import "server-only";
import { getEnvStatus } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type {
  CatalogPageData,
  CatalogQueryParams,
  DataResult,
  PublicCategory,
  PublicDistrict,
  PublicProductAvailability,
  PublicProductCard,
  PublicProductDetail,
  PublicProductImage,
  PublicReview,
  PublicStore,
  StoreDetailData,
} from "./types";

const UNCONFIGURED_MESSAGE =
  "Koneksi Supabase belum dikonfigurasi. Lengkapi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di .env.local untuk memuat data langsung dari database.";

interface RawStoreLocationJoin {
  is_primary?: boolean;
  district?:
    | { name: string; city_name: string; slug: string }
    | { name: string; city_name: string; slug: string }[]
    | null;
}

interface RawStoreRow {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  logo_url?: string | null;
  banner_url?: string | null;
  whatsapp_number: string | null;
  is_verified: boolean;
  is_open_now: boolean;
  created_at?: string;
  store_locations?: RawStoreLocationJoin[] | null;
}

interface RawProductRow {
  id: string;
  title: string;
  slug: string;
  short_description: string | null;
  description?: string | null;
  price_idr: number;
  compare_at_price_idr: number | null;
  unit: string;
  created_at: string;
  category:
    | { id: string; name: string; slug: string }
    | { id: string; name: string; slug: string }[]
    | null;
  store: RawStoreRow | RawStoreRow[] | null;
  product_images: PublicProductImage[] | null;
  product_availability:
    | PublicProductAvailability
    | PublicProductAvailability[]
    | null;
}

function unwrapSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function extractPrimaryDistrict(locations: RawStoreLocationJoin[] | null | undefined) {
  if (!locations || locations.length === 0) {
    return { district_name: null, city_name: null };
  }
  const primary = locations.find((loc) => loc.is_primary) ?? locations[0];
  const dist = unwrapSingle(primary?.district);
  return {
    district_name: dist?.name ?? null,
    city_name: dist?.city_name ?? null,
  };
}

function sortProductImages(
  images: PublicProductImage[] | null | undefined,
): PublicProductImage[] {
  if (!images || images.length === 0) return [];
  return [...images].sort((a, b) => {
    if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
    return a.sort_order - b.sort_order;
  });
}

function mapRawStore(row: RawStoreRow): PublicStore {
  const loc = extractPrimaryDistrict(row.store_locations);
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description ?? null,
    logo_url: row.logo_url ?? null,
    banner_url: row.banner_url ?? null,
    whatsapp_number: row.whatsapp_number,
    is_verified: row.is_verified,
    is_open_now: row.is_open_now,
    district_name: loc.district_name,
    city_name: loc.city_name,
    created_at: row.created_at ?? new Date().toISOString(),
  };
}

function mapRawProductToCard(row: RawProductRow): PublicProductCard | null {
  const category = unwrapSingle(row.category);
  const storeRow = unwrapSingle(row.store);
  if (!category || !storeRow) return null;

  const sortedImages = sortProductImages(row.product_images);
  const loc = extractPrimaryDistrict(storeRow.store_locations);
  const availability = unwrapSingle(row.product_availability);

  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    short_description: row.short_description,
    price_idr: row.price_idr,
    compare_at_price_idr: row.compare_at_price_idr,
    unit: row.unit,
    created_at: row.created_at,
    category,
    store: {
      id: storeRow.id,
      name: storeRow.name,
      slug: storeRow.slug,
      whatsapp_number: storeRow.whatsapp_number,
      is_verified: storeRow.is_verified,
      is_open_now: storeRow.is_open_now,
      district_name: loc.district_name,
      city_name: loc.city_name,
    },
    availability,
    primaryImage: sortedImages[0] ?? null,
  };
}

function sanitizeSearchTerm(input: string): string {
  return input.replace(/[,%()]/g, " ").trim().slice(0, 120);
}

async function getSupabaseOrError() {
  const envStatus = getEnvStatus();
  if (!envStatus.supabaseClientConfigured) {
    return {
      ok: false as const,
      code: "UNCONFIGURED" as const,
      message: UNCONFIGURED_MESSAGE,
    };
  }

  try {
    const supabase = await createClient();
    return { ok: true as const, supabase };
  } catch (err) {
    const detail =
      err instanceof Error ? err.message : "Gagal menginisialisasi klien Supabase.";
    return {
      ok: false as const,
      code: "QUERY_ERROR" as const,
      message: detail,
    };
  }
}

export async function getActiveCategories(): Promise<
  DataResult<PublicCategory[]>
> {
  const clientResult = await getSupabaseOrError();
  if (!clientResult.ok) return clientResult;

  const { data, error } = await clientResult.supabase
    .from("categories")
    .select("id, parent_id, name, slug, description, icon, sort_order")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    return {
      ok: false,
      code: "QUERY_ERROR",
      message: `Gagal memuat kategori dari Supabase: ${error.message}`,
    };
  }

  return { ok: true, data: (data ?? []) as PublicCategory[] };
}

export async function getAvailableDistricts(): Promise<
  DataResult<PublicDistrict[]>
> {
  const clientResult = await getSupabaseOrError();
  if (!clientResult.ok) return clientResult;

  const { data, error } = await clientResult.supabase
    .from("districts")
    .select("id, city_name, city_slug, province_name, name, slug, is_pilot")
    .eq("is_active", true)
    .order("is_pilot", { ascending: false })
    .order("city_name", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    return {
      ok: false,
      code: "QUERY_ERROR",
      message: `Gagal memuat daftar kecamatan: ${error.message}`,
    };
  }

  return { ok: true, data: (data ?? []) as PublicDistrict[] };
}

export async function getActiveStores(
  limit = 6,
): Promise<DataResult<PublicStore[]>> {
  const clientResult = await getSupabaseOrError();
  if (!clientResult.ok) return clientResult;

  const { data, error } = await clientResult.supabase
    .from("stores")
    .select(
      `
      id,
      name,
      slug,
      description,
      logo_url,
      banner_url,
      whatsapp_number,
      is_verified,
      is_open_now,
      created_at,
      store_locations(is_primary, district:districts(name, city_name, slug))
    `,
    )
    .eq("status", "active")
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    return {
      ok: false,
      code: "QUERY_ERROR",
      message: `Gagal memuat daftar toko aktif: ${error.message}`,
    };
  }

  const rows = (data ?? []) as unknown as RawStoreRow[];
  return { ok: true, data: rows.map(mapRawStore) };
}

export async function getCatalogProducts(
  params: CatalogQueryParams = {},
): Promise<DataResult<CatalogPageData>> {
  const clientResult = await getSupabaseOrError();
  if (!clientResult.ok) return clientResult;

  const supabase = clientResult.supabase;
  const pageSize = Math.min(Math.max(params.pageSize ?? 12, 1), 48);
  const page = Math.max(params.halaman ?? 1, 1);

  let categoryIdsToMatch: string[] | null = null;
  if (params.kategori) {
    const { data: allCats, error: catError } = await supabase
      .from("categories")
      .select("id, parent_id, slug")
      .eq("is_active", true);

    if (catError) {
      return {
        ok: false,
        code: "QUERY_ERROR",
        message: `Gagal memfilter kategori: ${catError.message}`,
      };
    }

    const categoryList = (allCats ?? []) as {
      id: string;
      parent_id: string | null;
      slug: string;
    }[];
    const matched = categoryList.find((c) => c.slug === params.kategori);
    if (!matched) {
      return {
        ok: true,
        data: { products: [], totalCount: 0, page, pageSize, totalPages: 0 },
      };
    }

    const childIds = categoryList
      .filter((c) => c.parent_id === matched.id)
      .map((c) => c.id);
    categoryIdsToMatch = [matched.id, ...childIds];
  }

  let storeIdsInDistrict: string[] | null = null;
  if (params.lokasi) {
    const { data: locRows, error: locError } = await supabase
      .from("store_locations")
      .select("store_id, district:districts!inner(slug)")
      .eq("district.slug", params.lokasi);

    if (locError) {
      return {
        ok: false,
        code: "QUERY_ERROR",
        message: `Gagal memfilter kecamatan: ${locError.message}`,
      };
    }

    const storeRows = (locRows ?? []) as { store_id: string }[];
    storeIdsInDistrict = Array.from(new Set(storeRows.map((r) => r.store_id)));
    if (storeIdsInDistrict.length === 0) {
      return {
        ok: true,
        data: { products: [], totalCount: 0, page, pageSize, totalPages: 0 },
      };
    }
  }

  let query = supabase
    .from("products")
    .select(
      `
      id,
      title,
      slug,
      short_description,
      price_idr,
      compare_at_price_idr,
      unit,
      created_at,
      category:categories!inner(id, name, slug),
      store:stores!inner(
        id,
        name,
        slug,
        whatsapp_number,
        is_verified,
        is_open_now,
        store_locations(is_primary, district:districts(name, city_name, slug))
      ),
      product_images(id, url, alt_text, sort_order, is_primary),
      product_availability(stock_qty, status, last_confirmed_at)
    `,
      { count: "exact" },
    )
    .eq("status", "published")
    .eq("store.status", "active");

  if (categoryIdsToMatch && categoryIdsToMatch.length > 0) {
    query = query.in("category_id", categoryIdsToMatch);
  }

  if (storeIdsInDistrict && storeIdsInDistrict.length > 0) {
    query = query.in("store_id", storeIdsInDistrict);
  }

  if (params.buka) {
    query = query.eq("store.is_open_now", true);
  }

  if (params.q) {
    const term = sanitizeSearchTerm(params.q);
    if (term) {
      query = query.or(
        `title.ilike.%${term}%,short_description.ilike.%${term}%`,
      );
    }
  }

  switch (params.urut) {
    case "termurah":
      query = query.order("price_idr", { ascending: true });
      break;
    case "termahal":
      query = query.order("price_idr", { ascending: false });
      break;
    case "terbaru":
    default:
      query = query.order("created_at", { ascending: false });
      break;
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, count, error } = await query.range(from, to);

  if (error) {
    return {
      ok: false,
      code: "QUERY_ERROR",
      message: `Gagal memuat katalog produk: ${error.message}`,
    };
  }

  const rows = (data ?? []) as unknown as RawProductRow[];
  const products = rows
    .map(mapRawProductToCard)
    .filter((item): item is PublicProductCard => item !== null);

  const totalCount = count ?? products.length;
  const totalPages = totalCount > 0 ? Math.ceil(totalCount / pageSize) : 0;

  return {
    ok: true,
    data: { products, totalCount, page, pageSize, totalPages },
  };
}

export async function getProductBySlug(
  slug: string,
): Promise<DataResult<PublicProductDetail | null>> {
  const clientResult = await getSupabaseOrError();
  if (!clientResult.ok) return clientResult;

  const supabase = clientResult.supabase;

  const { data, error } = await supabase
    .from("products")
    .select(
      `
      id,
      title,
      slug,
      short_description,
      description,
      price_idr,
      compare_at_price_idr,
      unit,
      created_at,
      category:categories!inner(id, name, slug),
      store:stores!inner(
        id,
        name,
        slug,
        whatsapp_number,
        is_verified,
        is_open_now,
        store_locations(is_primary, district:districts(name, city_name, slug))
      ),
      product_images(id, url, alt_text, sort_order, is_primary),
      product_availability(stock_qty, status, last_confirmed_at)
    `,
    )
    .eq("slug", slug)
    .eq("status", "published")
    .eq("store.status", "active")
    .maybeSingle();

  if (error) {
    return {
      ok: false,
      code: "QUERY_ERROR",
      message: `Gagal memuat detail produk: ${error.message}`,
    };
  }

  if (!data) return { ok: true, data: null };

  const rawRow = data as unknown as RawProductRow;
  const baseCard = mapRawProductToCard(rawRow);
  if (!baseCard) return { ok: true, data: null };

  const { data: reviewRows, error: reviewError } = await supabase
    .from("reviews")
    .select("id, rating, comment, created_at")
    .eq("product_id", baseCard.id)
    .eq("is_published", true)
    .order("created_at", { ascending: false })
    .limit(20);

  if (reviewError) {
    return {
      ok: false,
      code: "QUERY_ERROR",
      message: `Gagal memuat ulasan produk: ${reviewError.message}`,
    };
  }

  const reviews = (reviewRows ?? []) as PublicReview[];
  const reviewCount = reviews.length;
  const averageRating =
    reviewCount > 0
      ? Number(
          (
            reviews.reduce((sum, item) => sum + item.rating, 0) / reviewCount
          ).toFixed(1),
        )
      : null;

  return {
    ok: true,
    data: {
      ...baseCard,
      description: rawRow.description ?? null,
      images: sortProductImages(rawRow.product_images),
      reviews,
      averageRating,
      reviewCount,
    },
  };
}

export async function getRelatedProducts(
  categoryId: string,
  excludeProductId: string,
  limit = 4,
): Promise<DataResult<PublicProductCard[]>> {
  const clientResult = await getSupabaseOrError();
  if (!clientResult.ok) return clientResult;

  const { data, error } = await clientResult.supabase
    .from("products")
    .select(
      `
      id,
      title,
      slug,
      short_description,
      price_idr,
      compare_at_price_idr,
      unit,
      created_at,
      category:categories!inner(id, name, slug),
      store:stores!inner(
        id,
        name,
        slug,
        whatsapp_number,
        is_verified,
        is_open_now,
        store_locations(is_primary, district:districts(name, city_name, slug))
      ),
      product_images(id, url, alt_text, sort_order, is_primary),
      product_availability(stock_qty, status, last_confirmed_at)
    `,
    )
    .eq("status", "published")
    .eq("store.status", "active")
    .eq("category_id", categoryId)
    .neq("id", excludeProductId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    return {
      ok: false,
      code: "QUERY_ERROR",
      message: `Gagal memuat produk serupa: ${error.message}`,
    };
  }

  const rows = (data ?? []) as unknown as RawProductRow[];
  const products = rows
    .map(mapRawProductToCard)
    .filter((item): item is PublicProductCard => item !== null);

  return { ok: true, data: products };
}

export async function getStoreBySlug(
  slug: string,
  options: { q?: string; kategori?: string } = {},
): Promise<DataResult<StoreDetailData | null>> {
  const clientResult = await getSupabaseOrError();
  if (!clientResult.ok) return clientResult;

  const supabase = clientResult.supabase;

  const { data: storeData, error: storeError } = await supabase
    .from("stores")
    .select(
      `
      id,
      name,
      slug,
      description,
      logo_url,
      banner_url,
      whatsapp_number,
      is_verified,
      is_open_now,
      created_at,
      store_locations(is_primary, district:districts(name, city_name, slug))
    `,
    )
    .eq("slug", slug)
    .eq("status", "active")
    .maybeSingle();

  if (storeError) {
    return {
      ok: false,
      code: "QUERY_ERROR",
      message: `Gagal memuat profil toko: ${storeError.message}`,
    };
  }

  const rawStore = storeData as unknown as RawStoreRow | null;
  if (!rawStore) return { ok: true, data: null };

  const store = mapRawStore(rawStore);

  let productQuery = supabase
    .from("products")
    .select(
      `
      id,
      title,
      slug,
      short_description,
      price_idr,
      compare_at_price_idr,
      unit,
      created_at,
      category:categories!inner(id, name, slug),
      store:stores!inner(
        id,
        name,
        slug,
        whatsapp_number,
        is_verified,
        is_open_now,
        store_locations(is_primary, district:districts(name, city_name, slug))
      ),
      product_images(id, url, alt_text, sort_order, is_primary),
      product_availability(stock_qty, status, last_confirmed_at)
    `,
      { count: "exact" },
    )
    .eq("store_id", store.id)
    .eq("status", "published")
    .order("created_at", { ascending: false });

  if (options.kategori) {
    productQuery = productQuery.eq("category.slug", options.kategori);
  }

  if (options.q) {
    const term = sanitizeSearchTerm(options.q);
    if (term) {
      productQuery = productQuery.or(
        `title.ilike.%${term}%,short_description.ilike.%${term}%`,
      );
    }
  }

  const { data: productRows, count, error: productsError } = await productQuery;

  if (productsError) {
    return {
      ok: false,
      code: "QUERY_ERROR",
      message: `Gagal memuat produk milik toko: ${productsError.message}`,
    };
  }

  const rows = (productRows ?? []) as unknown as RawProductRow[];
  const products = rows
    .map(mapRawProductToCard)
    .filter((item): item is PublicProductCard => item !== null);

  return {
    ok: true,
    data: {
      store,
      products,
      totalProducts: count ?? products.length,
    },
  };
}
