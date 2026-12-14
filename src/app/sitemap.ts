import type { MetadataRoute } from "next";
import { getEnvStatus, hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getEnvStatus().appUrl.replace(/\/$/, "");
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${siteUrl}/katalog`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/dekat-saya`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/asisten`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];

  if (!hasSupabasePublicEnv()) {
    return entries;
  }

  try {
    const supabase = await createClient();
    const [storesRes, productsRes, locationsRes, districtsRes] =
      await Promise.all([
        supabase
          .from("stores")
          .select("id, slug, updated_at")
          .eq("status", "active")
          .limit(500),
        supabase
          .from("products")
          .select("slug, store_id, updated_at")
          .eq("status", "published")
          .limit(1000),
        supabase.from("store_locations").select("store_id, district_id"),
        supabase
          .from("districts")
          .select("id, city_slug, slug, updated_at")
          .eq("is_active", true),
      ]);

    const activeStores = storesRes.data ?? [];
    const activeStoreIds = new Set(activeStores.map((s) => s.id));

    for (const store of activeStores) {
      entries.push({
        url: `${siteUrl}/toko/${store.slug}`,
        lastModified: new Date(store.updated_at),
        changeFrequency: "daily",
        priority: 0.8,
      });
    }

    for (const product of productsRes.data ?? []) {
      if (!activeStoreIds.has(product.store_id)) continue;
      entries.push({
        url: `${siteUrl}/produk/${product.slug}`,
        lastModified: new Date(product.updated_at),
        changeFrequency: "daily",
        priority: 0.8,
      });
    }

    // Hanya indeks halaman wilayah yang memiliki minimal 1 toko aktif (cegah thin/doorway page)
    const populatedDistrictIds = new Set(
      (locationsRes.data ?? [])
        .filter((loc) => activeStoreIds.has(loc.store_id))
        .map((loc) => loc.district_id),
    );

    for (const dist of districtsRes.data ?? []) {
      if (!populatedDistrictIds.has(dist.id)) continue;
      entries.push({
        url: `${siteUrl}/lokasi/${dist.city_slug}/${dist.slug}`,
        lastModified: new Date(dist.updated_at),
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  } catch {
    // Tetap kembalikan halaman inti jika query gagal
  }

  return entries;
}
