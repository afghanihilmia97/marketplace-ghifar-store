import { cache } from "react";
import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";
import {
  DEFAULT_OPERATING_HOURS,
  type CategoryOption,
  type DistrictOption,
  type OperatingHoursMap,
  type SellerDashboardStats,
  type SellerProductDetail,
  type SellerProductListItem,
  type SellerStoreDetail,
  type VillageOption,
} from "@/features/seller/types";

function parseOperatingHours(raw: Json | null | undefined): OperatingHoursMap {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return DEFAULT_OPERATING_HOURS;
  }

  const record = raw as Record<string, unknown>;
  const result: OperatingHoursMap = { ...DEFAULT_OPERATING_HOURS };

  for (const day of Object.keys(DEFAULT_OPERATING_HOURS) as Array<
    keyof OperatingHoursMap
  >) {
    const entry = record[day];
    if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      const obj = entry as Record<string, unknown>;
      result[day] = {
        open:
          typeof obj.open === "string"
            ? obj.open
            : DEFAULT_OPERATING_HOURS[day].open,
        close:
          typeof obj.close === "string"
            ? obj.close
            : DEFAULT_OPERATING_HOURS[day].close,
        closed:
          typeof obj.closed === "boolean"
            ? obj.closed
            : DEFAULT_OPERATING_HOURS[day].closed,
      };
    }
  }

  return result;
}

export const getSellerStore = cache(
  async (ownerId: string): Promise<SellerStoreDetail | null> => {
  if (!hasSupabasePublicEnv()) return null;

  const supabase = await createClient();
  const { data: store } = await supabase
    .from("stores")
    .select(
      "id, owner_id, name, slug, description, logo_url, banner_url, whatsapp_number, status, is_verified, is_open_now, fulfillment_options, referral_code, operating_hours, seo_title, seo_description, created_at, updated_at",
    )
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!store) return null;

  const [locationRes, verificationRes] = await Promise.all([
    supabase
      .from("store_locations")
      .select(
        "id, district_id, village_id, address_line, postal_code, latitude, longitude, is_primary",
      )
      .eq("store_id", store.id)
      .order("is_primary", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("seller_verifications")
      .select(
        "id, status, business_doc_url, notes, review_notes, reviewed_at, created_at",
      )
      .eq("store_id", store.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  let districtName: string | null = null;
  let cityName: string | null = null;
  let villageName: string | null = null;

  if (locationRes.data) {
    const [districtRes, villageRes] = await Promise.all([
      supabase
        .from("districts")
        .select("name, city_name")
        .eq("id", locationRes.data.district_id)
        .maybeSingle(),
      locationRes.data.village_id
        ? supabase
            .from("villages")
            .select("name")
            .eq("id", locationRes.data.village_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    districtName = districtRes.data?.name ?? null;
    cityName = districtRes.data?.city_name ?? null;
    villageName = villageRes.data?.name ?? null;
  }

  return {
    id: store.id,
    ownerId: store.owner_id,
    name: store.name,
    slug: store.slug,
    description: store.description,
    logoUrl: store.logo_url,
    bannerUrl: store.banner_url,
    whatsappNumber: store.whatsapp_number,
    status: store.status,
    isVerified: store.is_verified,
    isOpenNow: store.is_open_now,
    fulfillmentOptions: Array.isArray(store.fulfillment_options)
      ? store.fulfillment_options
      : ["pickup"],
    referralCode: store.referral_code,
    operatingHours: parseOperatingHours(store.operating_hours),
    seoTitle: store.seo_title,
    seoDescription: store.seo_description,
    location: locationRes.data
      ? {
          id: locationRes.data.id,
          districtId: locationRes.data.district_id,
          districtName,
          cityName,
          villageId: locationRes.data.village_id,
          villageName,
          addressLine: locationRes.data.address_line,
          postalCode: locationRes.data.postal_code,
          latitude: locationRes.data.latitude,
          longitude: locationRes.data.longitude,
        }
      : null,
    latestVerification: verificationRes.data
      ? {
          id: verificationRes.data.id,
          status: verificationRes.data.status,
          businessDocUrl: verificationRes.data.business_doc_url,
          notes: verificationRes.data.notes,
          reviewNotes: verificationRes.data.review_notes,
          reviewedAt: verificationRes.data.reviewed_at,
          createdAt: verificationRes.data.created_at,
        }
      : null,
    createdAt: store.created_at,
    updatedAt: store.updated_at,
  };
});

export async function getSellerDashboardStats(
  storeId: string,
): Promise<SellerDashboardStats> {
  const empty: SellerDashboardStats = {
    totalProducts: 0,
    publishedProducts: 0,
    draftProducts: 0,
    lowOrOutStockProducts: 0,
    staleStockProducts: 0,
    storeViews: 0,
    productViews: 0,
    whatsappClicks: 0,
    mapDirectionClicks: 0,
  };

  if (!hasSupabasePublicEnv()) return empty;

  const supabase = await createClient();

  const [productsRes, eventsRes] = await Promise.all([
    supabase
      .from("products")
      .select("id, status")
      .eq("store_id", storeId),
    supabase
      .from("click_events")
      .select("event_type")
      .eq("store_id", storeId),
  ]);

  const products = productsRes.data ?? [];
  const productIds = products.map((p) => p.id);

  let lowOrOutStockProducts = 0;
  let staleStockProducts = 0;
  if (productIds.length > 0) {
    const { data: availRows } = await supabase
      .from("product_availability")
      .select("status, last_confirmed_at")
      .in("product_id", productIds);

    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    for (const row of availRows ?? []) {
      if (row.status === "low_stock" || row.status === "out_of_stock") {
        lowOrOutStockProducts += 1;
      }
      const confirmedMs = new Date(row.last_confirmed_at).getTime();
      if (!Number.isNaN(confirmedMs) && confirmedMs < sevenDaysAgo) {
        staleStockProducts += 1;
      }
    }
  }

  const events = eventsRes.data ?? [];
  let storeViews = 0;
  let productViews = 0;
  let whatsappClicks = 0;
  let mapDirectionClicks = 0;

  for (const ev of events) {
    switch (ev.event_type) {
      case "store_view":
        storeViews += 1;
        break;
      case "product_view":
        productViews += 1;
        break;
      case "whatsapp_click":
        whatsappClicks += 1;
        break;
      case "map_direction_click":
        mapDirectionClicks += 1;
        break;
    }
  }

  return {
    totalProducts: products.length,
    publishedProducts: products.filter((p) => p.status === "published").length,
    draftProducts: products.filter((p) => p.status === "draft").length,
    lowOrOutStockProducts,
    staleStockProducts,
    storeViews,
    productViews,
    whatsappClicks,
    mapDirectionClicks,
  };
}

export async function getActiveDistrictsAndVillages(): Promise<{
  districts: DistrictOption[];
  villages: VillageOption[];
}> {
  if (!hasSupabasePublicEnv()) {
    return { districts: [], villages: [] };
  }

  const supabase = await createClient();
  const [districtsRes, villagesRes] = await Promise.all([
    supabase
      .from("districts")
      .select("id, name, city_name, is_pilot")
      .eq("is_active", true)
      .order("is_pilot", { ascending: false })
      .order("name", { ascending: true }),
    supabase
      .from("villages")
      .select("id, district_id, name, postal_code")
      .eq("is_active", true)
      .order("name", { ascending: true }),
  ]);

  return {
    districts: (districtsRes.data ?? []).map((d) => ({
      id: d.id,
      name: d.name,
      cityName: d.city_name,
      isPilot: d.is_pilot,
    })),
    villages: (villagesRes.data ?? []).map((v) => ({
      id: v.id,
      districtId: v.district_id,
      name: v.name,
      postalCode: v.postal_code,
    })),
  };
}

export async function getActiveCategories(): Promise<CategoryOption[]> {
  if (!hasSupabasePublicEnv()) return [];

  const supabase = await createClient();
  const { data } = await supabase
    .from("categories")
    .select("id, name, slug, parent_id")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  return (data ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    parentId: c.parent_id,
  }));
}

export async function getSellerProducts(
  storeId: string,
): Promise<SellerProductListItem[]> {
  if (!hasSupabasePublicEnv()) return [];

  const supabase = await createClient();
  const { data: products } = await supabase
    .from("products")
    .select(
      "id, category_id, title, slug, price_idr, compare_at_price_idr, unit, status, updated_at",
    )
    .eq("store_id", storeId)
    .order("updated_at", { ascending: false });

  if (!products || products.length === 0) return [];

  const productIds = products.map((p) => p.id);
  const categoryIds = Array.from(new Set(products.map((p) => p.category_id)));

  const [categoriesRes, imagesRes, availabilityRes] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name")
      .in("id", categoryIds),
    supabase
      .from("product_images")
      .select("product_id, url, is_primary, sort_order")
      .in("product_id", productIds)
      .order("is_primary", { ascending: false })
      .order("sort_order", { ascending: true }),
    supabase
      .from("product_availability")
      .select("product_id, stock_qty, status, last_confirmed_at")
      .in("product_id", productIds),
  ]);

  const categoryMap = new Map(
    (categoriesRes.data ?? []).map((c) => [c.id, c.name]),
  );
  const imageMap = new Map<string, string>();
  for (const img of imagesRes.data ?? []) {
    if (!imageMap.has(img.product_id)) {
      imageMap.set(img.product_id, img.url);
    }
  }
  const availMap = new Map(
    (availabilityRes.data ?? []).map((a) => [a.product_id, a]),
  );

  return products.map((p) => {
    const avail = availMap.get(p.id);
    return {
      id: p.id,
      title: p.title,
      slug: p.slug,
      priceIdr: p.price_idr,
      compareAtPriceIdr: p.compare_at_price_idr,
      unit: p.unit,
      status: p.status,
      categoryName: categoryMap.get(p.category_id) ?? "Tanpa Kategori",
      primaryImageUrl: imageMap.get(p.id) ?? null,
      stockQty: avail?.stock_qty ?? 0,
      availabilityStatus: avail?.status ?? "in_stock",
      lastConfirmedAt: avail?.last_confirmed_at ?? null,
      updatedAt: p.updated_at,
    };
  });
}

export async function getSellerProductById(
  storeId: string,
  productId: string,
): Promise<SellerProductDetail | null> {
  if (!hasSupabasePublicEnv()) return null;

  const supabase = await createClient();
  const { data: product } = await supabase
    .from("products")
    .select(
      "id, store_id, category_id, title, slug, short_description, description, price_idr, compare_at_price_idr, unit, status, variants, is_custom_price, seo_title, seo_description",
    )
    .eq("id", productId)
    .eq("store_id", storeId)
    .maybeSingle();

  if (!product) return null;

  const [imagesRes, availRes] = await Promise.all([
    supabase
      .from("product_images")
      .select("id, url, alt_text, sort_order, is_primary")
      .eq("product_id", product.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("product_availability")
      .select("stock_qty, status, last_confirmed_at")
      .eq("product_id", product.id)
      .maybeSingle(),
  ]);

  return {
    id: product.id,
    storeId: product.store_id,
    categoryId: product.category_id,
    title: product.title,
    slug: product.slug,
    shortDescription: product.short_description,
    description: product.description,
    priceIdr: product.price_idr,
    compareAtPriceIdr: product.compare_at_price_idr,
    unit: product.unit,
    status: product.status,
    variants: Array.isArray(product.variants) ? product.variants : [],
    isCustomPrice: Boolean(product.is_custom_price),
    seoTitle: product.seo_title,
    seoDescription: product.seo_description,
    stockQty: availRes.data?.stock_qty ?? 0,
    availabilityStatus: availRes.data?.status ?? "in_stock",
    lastConfirmedAt: availRes.data?.last_confirmed_at ?? null,
    images: (imagesRes.data ?? []).map((img) => ({
      id: img.id,
      url: img.url,
      altText: img.alt_text,
      sortOrder: img.sort_order,
      isPrimary: img.is_primary,
    })),
  };
}
