import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { NearbyStoreItem } from "@/features/near-you/types";

const nearYouQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radiusKm: z.coerce.number().min(0.5).max(100).default(10),
  openOnly: z.enum(["true", "false"]).optional(),
});

export async function GET(request: NextRequest) {
  if (!hasSupabasePublicEnv()) {
    return NextResponse.json(
      { error: "Konfigurasi Supabase belum lengkap.", stores: [] },
      { status: 503 },
    );
  }

  const { searchParams } = new URL(request.url);
  const parsed = nearYouQuerySchema.safeParse({
    lat: searchParams.get("lat"),
    lng: searchParams.get("lng"),
    radiusKm: searchParams.get("radiusKm") ?? 10,
    openOnly: searchParams.get("openOnly") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Parameter koordinat atau radius tidak valid.", stores: [] },
      { status: 400 },
    );
  }

  const { lat, lng, radiusKm, openOnly } = parsed.data;
  const radiusMeters = Math.round(radiusKm * 1000);

  try {
    const supabase = await createClient();
    const { data: rpcRows, error: rpcError } = await supabase.rpc(
      "nearby_stores",
      {
        p_lat: lat,
        p_lng: lng,
        p_radius_meters: radiusMeters,
        p_limit: 50,
      },
    );

    if (rpcError) {
      return NextResponse.json(
        { error: `Gagal mencari toko terdekat: ${rpcError.message}`, stores: [] },
        { status: 500 },
      );
    }

    const rows = rpcRows ?? [];
    if (rows.length === 0) {
      return NextResponse.json({
        center: { lat, lng },
        radiusKm,
        stores: [],
      });
    }

    const storeIds = rows.map((r) => r.store_id);
    const districtIds = Array.from(new Set(rows.map((r) => r.district_id)));

    const [storesMetaRes, districtsMetaRes] = await Promise.all([
      supabase
        .from("stores")
        .select("id, whatsapp_number, is_verified, is_open_now")
        .in("id", storeIds),
      supabase
        .from("districts")
        .select("id, name, city_name")
        .in("id", districtIds),
    ]);

    const storeMetaMap = new Map(
      (storesMetaRes.data ?? []).map((s) => [s.id, s]),
    );
    const districtMetaMap = new Map(
      (districtsMetaRes.data ?? []).map((d) => [d.id, d]),
    );

    let stores: NearbyStoreItem[] = rows.map((r) => {
      const meta = storeMetaMap.get(r.store_id);
      const dist = districtMetaMap.get(r.district_id);
      return {
        storeId: r.store_id,
        storeName: r.store_name,
        storeSlug: r.store_slug,
        districtId: r.district_id,
        districtName: dist?.name ?? null,
        cityName: dist?.city_name ?? null,
        addressLine: r.address_line,
        latitude: r.latitude,
        longitude: r.longitude,
        distanceMeters: Math.round(r.distance_meters),
        whatsappNumber: meta?.whatsapp_number ?? null,
        isVerified: meta?.is_verified ?? false,
        isOpenNow: meta?.is_open_now ?? false,
      };
    });

    if (openOnly === "true") {
      stores = stores.filter((s) => s.isOpenNow);
    }

    return NextResponse.json({
      center: { lat, lng },
      radiusKm,
      stores,
    });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mencari toko terdekat.", stores: [] },
      { status: 500 },
    );
  }
}
