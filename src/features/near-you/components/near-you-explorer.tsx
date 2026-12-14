"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useState } from "react";
import { WhatsAppButton } from "@/components/ui/whatsapp-button";
import { trackClickEvent } from "@/features/analytics/client";
import type {
  NearbyStoreItem,
  NearYouDistrictOption,
} from "@/features/near-you/types";

const NearYouMap = dynamic(
  () =>
    import("@/features/near-you/components/near-you-map").then(
      (mod) => mod.NearYouMap,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[380px] w-full items-center justify-center rounded-2xl border border-neutral-200 bg-neutral-100 text-sm text-neutral-600 sm:h-[460px]">
        Memuat peta OpenStreetMap...
      </div>
    ),
  },
);

const RADIUS_OPTIONS = [1, 3, 5, 10, 25, 50];
const DEFAULT_CENTER = { lat: -6.0112, lng: 106.0485 }; // Jombang, Kota Cilegon

type NearYouExplorerProps = {
  districts: NearYouDistrictOption[];
  initialStores: NearbyStoreItem[];
};

function formatDistance(meters: number | null): string | null {
  if (meters === null) return null;
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function NearYouExplorer({
  districts,
  initialStores,
}: NearYouExplorerProps) {
  const pilotDistrict = districts.find((d) => d.isPilot) ?? districts[0] ?? null;
  const initialCenter =
    pilotDistrict?.centerLat && pilotDistrict?.centerLng
      ? { lat: pilotDistrict.centerLat, lng: pilotDistrict.centerLng }
      : DEFAULT_CENTER;

  const [center, setCenter] = useState(initialCenter);
  const [radiusKm, setRadiusKm] = useState(10);
  const [selectedDistrictId, setSelectedDistrictId] = useState("");
  const [openOnly, setOpenOnly] = useState(false);
  const [hasActiveRadius, setHasActiveRadius] = useState(false);
  const [stores, setStores] = useState<NearbyStoreItem[]>(initialStores);
  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(
    "Menampilkan seluruh toko aktif. Pilih kecamatan atau aktifkan lokasi perangkat untuk menghitung jarak terdekat.",
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const searchByCoordinates = useCallback(
    async (
      lat: number,
      lng: number,
      nextRadiusKm: number,
      nextOpenOnly: boolean,
      label: string,
    ) => {
      setIsLoading(true);
      setErrorMessage(null);
      setCenter({ lat, lng });
      setHasActiveRadius(true);

      try {
        const res = await fetch(
          `/api/near-you?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(
            String(lng),
          )}&radiusKm=${encodeURIComponent(String(nextRadiusKm))}&openOnly=${
            nextOpenOnly ? "true" : "false"
          }`,
        );
        const data = (await res.json()) as {
          stores?: NearbyStoreItem[];
          error?: string;
        };

        if (!res.ok) {
          setErrorMessage(data.error ?? "Gagal memuat toko terdekat.");
          return;
        }

        const list = data.stores ?? [];
        setStores(list);
        setSelectedStoreId(list[0]?.storeId ?? null);
        setStatusMessage(
          `Ditemukan ${list.length} toko dalam radius ${nextRadiusKm} km dari ${label}.`,
        );
      } catch {
        setErrorMessage("Gagal terhubung ke server pencarian lokasi.");
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const handleUseGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setErrorMessage(
        "Browser tidak mendukung GPS. Anda tetap bisa memilih kecamatan secara manual.",
      );
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setStatusMessage("Mengambil lokasi perangkat Anda...");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSelectedDistrictId("");
        void searchByCoordinates(
          pos.coords.latitude,
          pos.coords.longitude,
          radiusKm,
          openOnly,
          "lokasi perangkat Anda",
        );
      },
      () => {
        setIsLoading(false);
        setErrorMessage(
          "Izin lokasi ditolak. Tidak masalah, silakan pilih kecamatan di dropdown untuk mencari toko sekitar.",
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleDistrictChange = (districtId: string) => {
    setSelectedDistrictId(districtId);
    if (!districtId) {
      setHasActiveRadius(false);
      setStores(
        openOnly ? initialStores.filter((s) => s.isOpenNow) : initialStores,
      );
      setStatusMessage("Menampilkan seluruh toko aktif.");
      return;
    }

    const district = districts.find((d) => d.id === districtId);
    if (!district) return;

    if (district.centerLat !== null && district.centerLng !== null) {
      void searchByCoordinates(
        district.centerLat,
        district.centerLng,
        radiusKm,
        openOnly,
        `Kecamatan ${district.name}, ${district.cityName}`,
      );
    } else {
      setHasActiveRadius(false);
      const filtered = initialStores.filter(
        (s) => s.districtId === district.id && (!openOnly || s.isOpenNow),
      );
      setStores(filtered);
      setStatusMessage(
        `Menampilkan ${filtered.length} toko di Kecamatan ${district.name}.`,
      );
    }
  };

  const handleRadiusChange = (nextRadius: number) => {
    setRadiusKm(nextRadius);
    if (hasActiveRadius) {
      const dist = districts.find((d) => d.id === selectedDistrictId);
      const label = dist
        ? `Kecamatan ${dist.name}, ${dist.cityName}`
        : "titik pencarian saat ini";
      void searchByCoordinates(center.lat, center.lng, nextRadius, openOnly, label);
    }
  };

  const handleOpenOnlyChange = (checked: boolean) => {
    setOpenOnly(checked);
    if (hasActiveRadius) {
      const dist = districts.find((d) => d.id === selectedDistrictId);
      const label = dist
        ? `Kecamatan ${dist.name}, ${dist.cityName}`
        : "titik pencarian saat ini";
      void searchByCoordinates(center.lat, center.lng, radiusKm, checked, label);
    } else {
      const base = selectedDistrictId
        ? initialStores.filter((s) => s.districtId === selectedDistrictId)
        : initialStores;
      setStores(checked ? base.filter((s) => s.isOpenNow) : base);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4">
        <div className="grid gap-3 md:grid-cols-12 md:items-end">
          <div className="md:col-span-4">
            <label
              htmlFor="nearyou-district"
              className="mb-1.5 block text-xs font-semibold text-neutral-700"
            >
              Pilih Kecamatan (Manual)
            </label>
            <select
              id="nearyou-district"
              value={selectedDistrictId}
              onChange={(event) => handleDistrictChange(event.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
            >
              <option value="">Semua Wilayah Aktif</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}, {d.cityName}
                  {d.isPilot ? " (Pilot)" : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="nearyou-radius"
              className="mb-1.5 block text-xs font-semibold text-neutral-700"
            >
              Radius Jarak
            </label>
            <select
              id="nearyou-radius"
              value={radiusKm}
              onChange={(event) => handleRadiusChange(Number(event.target.value))}
              className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
            >
              {RADIUS_OPTIONS.map((km) => (
                <option key={km} value={km}>
                  Dalam {km} km
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-neutral-800">
              <input
                type="checkbox"
                checked={openOnly}
                onChange={(event) => handleOpenOnlyChange(event.target.checked)}
                className="h-4 w-4 rounded border-neutral-300 accent-brand-600"
              />
              <span>Toko Buka</span>
            </label>
          </div>

          <div className="md:col-span-3">
            <button
              type="button"
              onClick={handleUseGps}
              disabled={isLoading}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:bg-neutral-300 disabled:text-neutral-600"
            >
              {isLoading ? "Mencari..." : "Gunakan Lokasi Saya"}
            </button>
          </div>
        </div>

        {statusMessage ? (
          <p className="text-xs text-neutral-600">{statusMessage}</p>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800"
          >
            {errorMessage}
          </div>
        ) : null}
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <NearYouMap
            center={center}
            radiusKm={radiusKm}
            hasActiveRadius={hasActiveRadius}
            stores={stores}
            selectedStoreId={selectedStoreId}
            onSelectStore={setSelectedStoreId}
          />
        </div>

        <div className="space-y-3 lg:col-span-5">
          <h2 className="text-base font-bold text-neutral-900">
            Toko di Sekitar ({stores.length})
          </h2>

          {stores.length === 0 ? (
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 text-sm text-neutral-600">
              Belum ada toko aktif dalam radius pencarian ini. Coba perbesar radius jarak atau pilih kecamatan lain.
            </div>
          ) : (
            <div className="max-h-[460px] space-y-3 overflow-y-auto pr-1">
              {stores.map((store) => {
                const distanceLabel = formatDistance(store.distanceMeters);
                const isSelected = store.storeId === selectedStoreId;
                const mapsUrl =
                  store.latitude !== null && store.longitude !== null
                    ? `https://www.google.com/maps/dir/?api=1&destination=${store.latitude},${store.longitude}`
                    : null;

                return (
                  <article
                    key={store.storeId}
                    className={`rounded-xl border bg-white p-4 transition-colors ${
                      isSelected
                        ? "border-brand-600 ring-1 ring-brand-600"
                        : "border-neutral-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <button
                          type="button"
                          onClick={() => setSelectedStoreId(store.storeId)}
                          className="text-left text-base font-bold text-neutral-900 hover:text-brand-700"
                        >
                          {store.storeName}
                        </button>
                        <p className="mt-0.5 text-xs text-neutral-600">
                          {store.addressLine}
                        </p>
                      </div>

                      {distanceLabel ? (
                        <span className="shrink-0 rounded-md border border-brand-200 bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
                          {distanceLabel}
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={
                          store.isOpenNow
                            ? "font-semibold text-brand-700"
                            : "font-medium text-neutral-500"
                        }
                      >
                        {store.isOpenNow ? "Sedang Buka" : "Tutup"}
                      </span>
                      {store.isVerified ? (
                        <span className="text-neutral-600">Terverifikasi</span>
                      ) : null}
                      {store.districtName ? (
                        <span className="text-neutral-500">
                          {store.districtName}
                          {store.cityName ? `, ${store.cityName}` : ""}
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link
                        href={`/toko/${store.storeSlug}`}
                        className="inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-3 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
                      >
                        Lihat Toko
                      </Link>

                      {mapsUrl ? (
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() =>
                            trackClickEvent({
                              eventType: "map_direction_click",
                              storeId: store.storeId,
                              districtId: store.districtId,
                              source: "near_you_list",
                            })
                          }
                          className="inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-3 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
                        >
                          Arah Peta
                        </a>
                      ) : null}

                      {store.whatsappNumber ? (
                        <WhatsAppButton
                          phone={store.whatsappNumber}
                          message={`Halo ${store.storeName}, saya menemukan toko Anda lewat Ghifar Near You dan ingin bertanya mengenai produk yang tersedia.`}
                          label="WhatsApp"
                          storeId={store.storeId}
                          source="near_you_list"
                          className="min-h-[40px] px-3 py-1.5 text-xs"
                        />
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
