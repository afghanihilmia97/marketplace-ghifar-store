import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type {
  NearbyStoreItem,
  NearYouDistrictOption,
} from "@/features/near-you/types";

export async function getNearYouInitialData(): Promise<{
  districts: NearYouDistrictOption[];
  stores: NearbyStoreItem[];
}> {
  if (!hasSupabasePublicEnv()) {
    return { districts: [], stores: [] };
  }

  const supabase = await createClient();
  const [districtsRes, storesRes, locationsRes] = await Promise.all([
    supabase
      .from("districts")
      .select(
        "id, name, slug, city_name, city_slug, is_pilot, center_lat, center_lng",
      )
      .eq("is_active", true)
      .order("is_pilot", { ascending: false })
      .order("city_name", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("stores")
      .select("id, name, slug, whatsapp_number, is_verified, is_open_now")
      .eq("status", "active")
      .order("is_verified", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("store_locations")
      .select(
        "store_id, district_id, address_line, latitude, longitude, is_primary",
      )
      .order("is_primary", { ascending: false }),
  ]);

  const districts: NearYouDistrictOption[] = (districtsRes.data ?? []).map(
    (d) => ({
      id: d.id,
      name: d.name,
      slug: d.slug,
      cityName: d.city_name,
      citySlug: d.city_slug,
      isPilot: d.is_pilot,
      centerLat: d.center_lat,
      centerLng: d.center_lng,
    }),
  );

  const districtMap = new Map(districts.map((d) => [d.id, d]));
  const locationMap = new Map<
    string,
    {
      districtId: string;
      addressLine: string;
      latitude: number | null;
      longitude: number | null;
    }
  >();

  for (const loc of locationsRes.data ?? []) {
    if (!locationMap.has(loc.store_id)) {
      locationMap.set(loc.store_id, {
        districtId: loc.district_id,
        addressLine: loc.address_line,
        latitude: loc.latitude,
        longitude: loc.longitude,
      });
    }
  }

  const stores: NearbyStoreItem[] = [];
  for (const s of storesRes.data ?? []) {
    const loc = locationMap.get(s.id);
    if (!loc) continue;
    const dist = districtMap.get(loc.districtId);
    stores.push({
      storeId: s.id,
      storeName: s.name,
      storeSlug: s.slug,
      districtId: loc.districtId,
      districtName: dist?.name ?? null,
      cityName: dist?.cityName ?? null,
      addressLine: loc.addressLine,
      latitude: loc.latitude,
      longitude: loc.longitude,
      distanceMeters: null,
      whatsappNumber: s.whatsapp_number,
      isVerified: s.is_verified,
      isOpenNow: s.is_open_now,
    });
  }

  return { districts, stores };
}
