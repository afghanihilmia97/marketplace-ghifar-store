import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

type NominatimAddress = {
  road?: string;
  house_number?: string;
  neighbourhood?: string;
  suburb?: string;
  village?: string;
  city_district?: string;
  district?: string;
  municipality?: string;
  city?: string;
  county?: string;
  town?: string;
  postcode?: string;
};

type NominatimResponse = {
  display_name?: string;
  address?: NominatimAddress;
};

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    lat: searchParams.get("lat"),
    lng: searchParams.get("lng"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Koordinat lat/lng tidak valid." },
      { status: 400 },
    );
  }

  const { lat, lng } = parsed.data;
  const nominatimUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
    String(lat),
  )}&lon=${encodeURIComponent(String(lng))}&accept-language=id&addressdetails=1`;

  try {
    const response = await fetch(nominatimUrl, {
      headers: {
        "User-Agent": "GhifarStore/1.0 (Hyperlocal Marketplace Indonesia)",
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "Layanan pencari alamat sedang tidak merespons." },
        { status: 502 },
      );
    }

    const data = (await response.json()) as NominatimResponse;
    const addr = data.address ?? {};

    const streetParts = [
      addr.road,
      addr.house_number ? `No. ${addr.house_number}` : null,
      addr.neighbourhood,
    ].filter((part): part is string => Boolean(part));

    const villageName = addr.village ?? addr.suburb ?? null;
    const districtName =
      addr.city_district ?? addr.district ?? addr.municipality ?? null;
    const cityName = addr.city ?? addr.town ?? addr.county ?? null;

    const fallbackLine = data.display_name
      ? data.display_name.split(",").slice(0, 3).join(", ").trim()
      : "";

    const addressLine =
      streetParts.length > 0
        ? [
            streetParts.join(", "),
            villageName,
            districtName,
          ]
            .filter(Boolean)
            .join(", ")
        : fallbackLine;

    return NextResponse.json({
      addressLine: addressLine || null,
      postalCode: addr.postcode ?? null,
      villageName,
      districtName,
      cityName,
      displayName: data.display_name ?? null,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengambil detail alamat dari koordinat." },
      { status: 502 },
    );
  }
}
