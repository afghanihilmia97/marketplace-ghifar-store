import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type {
  AdminAnalyticsData,
  AdminAuditLogItem,
  AdminCategoryItem,
  AdminDistrictItem,
  AdminOverviewStats,
  AdminPlatformSettingItem,
  AdminProductItem,
  AdminReportItem,
  AdminStoreItem,
  AdminUserItem,
  AdminVerificationItem,
} from "@/features/admin/types";

export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  const empty: AdminOverviewStats = {
    totalUsers: 0,
    totalStores: 0,
    pendingStores: 0,
    activeStores: 0,
    pendingVerifications: 0,
    totalProducts: 0,
    publishedProducts: 0,
    openReports: 0,
    activeDistricts: 0,
    activeCategories: 0,
  };

  if (!hasSupabasePublicEnv()) return empty;

  const supabase = await createClient();
  const [
    usersRes,
    storesRes,
    verificationsRes,
    productsRes,
    reportsRes,
    districtsRes,
    categoriesRes,
  ] = await Promise.all([
    supabase.from("users").select("id", { count: "exact", head: true }),
    supabase.from("stores").select("id, status"),
    supabase
      .from("seller_verifications")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase.from("products").select("id, status"),
    supabase
      .from("reports")
      .select("id", { count: "exact", head: true })
      .eq("status", "open"),
    supabase
      .from("districts")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
    supabase
      .from("categories")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
  ]);

  const stores = storesRes.data ?? [];
  const products = productsRes.data ?? [];

  return {
    totalUsers: usersRes.count ?? 0,
    totalStores: stores.length,
    pendingStores: stores.filter((s) => s.status === "pending").length,
    activeStores: stores.filter((s) => s.status === "active").length,
    pendingVerifications: verificationsRes.count ?? 0,
    totalProducts: products.length,
    publishedProducts: products.filter((p) => p.status === "published").length,
    openReports: reportsRes.count ?? 0,
    activeDistricts: districtsRes.count ?? 0,
    activeCategories: categoriesRes.count ?? 0,
  };
}

export async function getAdminStoresAndVerifications(): Promise<{
  stores: AdminStoreItem[];
  verifications: AdminVerificationItem[];
}> {
  if (!hasSupabasePublicEnv()) {
    return { stores: [], verifications: [] };
  }

  const supabase = await createClient();
  const [
    storesRes,
    usersRes,
    locationsRes,
    districtsRes,
    productsRes,
    verificationsRes,
  ] = await Promise.all([
    supabase
      .from("stores")
      .select(
        "id, owner_id, name, slug, whatsapp_number, status, is_verified, is_featured, is_open_now, created_at",
      )
      .order("created_at", { ascending: false }),
    supabase.from("users").select("id, email, full_name"),
    supabase
      .from("store_locations")
      .select("store_id, district_id, is_primary"),
    supabase.from("districts").select("id, name, city_name"),
    supabase.from("products").select("store_id"),
    supabase
      .from("seller_verifications")
      .select(
        "id, store_id, applicant_id, business_doc_url, notes, status, review_notes, created_at",
      )
      .order("created_at", { ascending: false }),
  ]);

  const userMap = new Map(
    (usersRes.data ?? []).map((u) => [u.id, { email: u.email, fullName: u.full_name }]),
  );
  const districtMap = new Map(
    (districtsRes.data ?? []).map((d) => [d.id, `${d.name}, ${d.city_name}`]),
  );
  const storeDistrictMap = new Map<string, string>();
  for (const loc of locationsRes.data ?? []) {
    if (!storeDistrictMap.has(loc.store_id) || loc.is_primary) {
      const label = districtMap.get(loc.district_id);
      if (label) storeDistrictMap.set(loc.store_id, label);
    }
  }
  const productCountMap = new Map<string, number>();
  for (const p of productsRes.data ?? []) {
    productCountMap.set(p.store_id, (productCountMap.get(p.store_id) ?? 0) + 1);
  }

  const storesData = storesRes.data ?? [];
  const storeInfoMap = new Map(
    storesData.map((s) => [s.id, { name: s.name, slug: s.slug }]),
  );

  const stores: AdminStoreItem[] = storesData.map((s) => {
    const owner = userMap.get(s.owner_id);
    return {
      id: s.id,
      name: s.name,
      slug: s.slug,
      ownerEmail: owner?.email ?? "-",
      ownerName: owner?.fullName ?? null,
      whatsappNumber: s.whatsapp_number,
      districtLabel: storeDistrictMap.get(s.id) ?? null,
      status: s.status,
      isVerified: s.is_verified,
      isFeatured: s.is_featured,
      isOpenNow: s.is_open_now,
      productCount: productCountMap.get(s.id) ?? 0,
      createdAt: s.created_at,
    };
  });

  const verifications: AdminVerificationItem[] = (verificationsRes.data ?? []).map(
    (v) => {
      const store = storeInfoMap.get(v.store_id);
      const applicant = userMap.get(v.applicant_id);
      return {
        id: v.id,
        storeId: v.store_id,
        storeName: store?.name ?? "Toko tidak ditemukan",
        storeSlug: store?.slug ?? "",
        applicantEmail: applicant?.email ?? "-",
        businessDocUrl: v.business_doc_url,
        notes: v.notes,
        status: v.status,
        reviewNotes: v.review_notes,
        createdAt: v.created_at,
      };
    },
  );

  return { stores, verifications };
}

export async function getAdminProducts(): Promise<AdminProductItem[]> {
  if (!hasSupabasePublicEnv()) return [];

  const supabase = await createClient();
  const [productsRes, storesRes, categoriesRes] = await Promise.all([
    supabase
      .from("products")
      .select(
        "id, store_id, category_id, title, slug, price_idr, unit, status, is_featured, updated_at",
      )
      .order("updated_at", { ascending: false })
      .limit(100),
    supabase.from("stores").select("id, name, status"),
    supabase.from("categories").select("id, name"),
  ]);

  const storeMap = new Map(
    (storesRes.data ?? []).map((s) => [s.id, { name: s.name, status: s.status }]),
  );
  const categoryMap = new Map(
    (categoriesRes.data ?? []).map((c) => [c.id, c.name]),
  );

  return (productsRes.data ?? []).map((p) => {
    const store = storeMap.get(p.store_id);
    return {
      id: p.id,
      title: p.title,
      slug: p.slug,
      storeName: store?.name ?? "Toko tidak ditemukan",
      storeStatus: store?.status ?? "pending",
      categoryName: categoryMap.get(p.category_id) ?? "Tanpa Kategori",
      priceIdr: p.price_idr,
      unit: p.unit,
      status: p.status,
      isFeatured: p.is_featured,
      updatedAt: p.updated_at,
    };
  });
}

export async function getAdminDistricts(): Promise<AdminDistrictItem[]> {
  if (!hasSupabasePublicEnv()) return [];

  const supabase = await createClient();
  const [districtsRes, villagesRes] = await Promise.all([
    supabase
      .from("districts")
      .select(
        "id, city_name, city_slug, province_name, name, slug, is_pilot, is_active",
      )
      .order("is_pilot", { ascending: false })
      .order("city_name", { ascending: true })
      .order("name", { ascending: true }),
    supabase.from("villages").select("district_id"),
  ]);

  const countMap = new Map<string, number>();
  for (const v of villagesRes.data ?? []) {
    countMap.set(v.district_id, (countMap.get(v.district_id) ?? 0) + 1);
  }

  return (districtsRes.data ?? []).map((d) => ({
    id: d.id,
    cityName: d.city_name,
    citySlug: d.city_slug,
    provinceName: d.province_name,
    name: d.name,
    slug: d.slug,
    isPilot: d.is_pilot,
    isActive: d.is_active,
    villageCount: countMap.get(d.id) ?? 0,
  }));
}

export async function getAdminCategories(): Promise<AdminCategoryItem[]> {
  if (!hasSupabasePublicEnv()) return [];

  const supabase = await createClient();
  const { data } = await supabase
    .from("categories")
    .select("id, name, slug, parent_id, sort_order, is_active")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  const rows = data ?? [];
  const nameMap = new Map(rows.map((r) => [r.id, r.name]));

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    parentId: r.parent_id,
    parentName: r.parent_id ? (nameMap.get(r.parent_id) ?? null) : null,
    sortOrder: r.sort_order,
    isActive: r.is_active,
  }));
}

export async function getAdminReportsAndAuditLogs(): Promise<{
  reports: AdminReportItem[];
  auditLogs: AdminAuditLogItem[];
}> {
  if (!hasSupabasePublicEnv()) {
    return { reports: [], auditLogs: [] };
  }

  const supabase = await createClient();
  const [reportsRes, logsRes, usersRes] = await Promise.all([
    supabase
      .from("reports")
      .select("id, target_type, target_id, reason, details, status, created_at")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("audit_logs")
      .select("id, actor_id, action, entity_type, entity_id, metadata, created_at")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase.from("users").select("id, email"),
  ]);

  const userMap = new Map((usersRes.data ?? []).map((u) => [u.id, u.email]));

  return {
    reports: (reportsRes.data ?? []).map((r) => ({
      id: r.id,
      targetType: r.target_type,
      targetId: r.target_id,
      reason: r.reason,
      details: r.details,
      status: r.status,
      createdAt: r.created_at,
    })),
    auditLogs: (logsRes.data ?? []).map((log) => ({
      id: log.id,
      actorEmail: log.actor_id ? (userMap.get(log.actor_id) ?? null) : null,
      action: log.action,
      entityType: log.entity_type,
      entityId: log.entity_id,
      metadata:
        log.metadata && typeof log.metadata === "object" && !Array.isArray(log.metadata)
          ? (log.metadata as Record<string, unknown>)
          : {},
      createdAt: log.created_at,
    })),
  };
}

export async function getAdminUsers(): Promise<AdminUserItem[]> {
  if (!hasSupabasePublicEnv()) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("users")
    .select("id, email, full_name, phone, role, is_active, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  return (data ?? []).map((u) => ({
    id: u.id,
    email: u.email,
    fullName: u.full_name,
    phone: u.phone,
    role: u.role,
    isActive: u.is_active,
    createdAt: u.created_at,
  }));
}

export async function getAdminAnalyticsData(): Promise<AdminAnalyticsData> {
  const empty: AdminAnalyticsData = {
    totalStoreViews: 0,
    totalProductViews: 0,
    totalWhatsappClicks: 0,
    totalMapClicks: 0,
    totalCatalogSearches: 0,
    totalAiSearches: 0,
    topQueries: [],
    zeroResultQueries: [],
  };
  if (!hasSupabasePublicEnv()) return empty;

  const supabase = await createClient();
  const [clicksRes, searchRes, aiRes] = await Promise.all([
    supabase
      .from("click_events")
      .select("event_type")
      .order("created_at", { ascending: false })
      .limit(2000),
    supabase
      .from("search_logs")
      .select("query_text, result_count")
      .order("created_at", { ascending: false })
      .limit(1000),
    supabase.from("ai_search_logs").select("id", { count: "exact", head: true }),
  ]);

  let totalStoreViews = 0;
  let totalProductViews = 0;
  let totalWhatsappClicks = 0;
  let totalMapClicks = 0;

  for (const row of clicksRes.data ?? []) {
    if (row.event_type === "store_view") totalStoreViews += 1;
    else if (row.event_type === "product_view") totalProductViews += 1;
    else if (row.event_type === "whatsapp_click") totalWhatsappClicks += 1;
    else if (row.event_type === "map_direction_click") totalMapClicks += 1;
  }

  const allQueryCounts = new Map<string, number>();
  const zeroQueryCounts = new Map<string, number>();
  const searchRows = searchRes.data ?? [];

  for (const row of searchRows) {
    const q = row.query_text.trim().toLowerCase();
    if (!q) continue;
    allQueryCounts.set(q, (allQueryCounts.get(q) ?? 0) + 1);
    if (row.result_count === 0) {
      zeroQueryCounts.set(q, (zeroQueryCounts.get(q) ?? 0) + 1);
    }
  }

  const topQueries = Array.from(allQueryCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([query, count]) => ({ query, count }));

  const zeroResultQueries = Array.from(zeroQueryCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([query, count]) => ({ query, count }));

  return {
    totalStoreViews,
    totalProductViews,
    totalWhatsappClicks,
    totalMapClicks,
    totalCatalogSearches: searchRows.length,
    totalAiSearches: aiRes.count ?? 0,
    topQueries,
    zeroResultQueries,
  };
}

export async function getAdminPlatformSettings(): Promise<
  AdminPlatformSettingItem[]
> {
  if (!hasSupabasePublicEnv()) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("platform_settings")
    .select("key, value, description, is_public, updated_at")
    .order("key", { ascending: true });

  return (data ?? []).map((row) => ({
    key: row.key,
    valueText:
      typeof row.value === "string"
        ? row.value
        : JSON.stringify(row.value),
    description: row.description,
    isPublic: row.is_public,
    updatedAt: row.updated_at,
  }));
}
