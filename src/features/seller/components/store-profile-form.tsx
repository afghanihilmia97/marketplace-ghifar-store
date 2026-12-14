"use client";

import { useActionState, useMemo, useState } from "react";
import { ImageUploadField } from "@/components/ui/image-upload-field";
import { saveStoreProfileAction } from "@/features/seller/actions";
import {
  DEFAULT_OPERATING_HOURS,
  INITIAL_SELLER_ACTION_STATE,
  type DistrictOption,
  type OperatingHoursMap,
  type SellerStoreDetail,
  type VillageOption,
} from "@/features/seller/types";

type StoreProfileFormProps = {
  store: SellerStoreDetail | null;
  districts: DistrictOption[];
  villages: VillageOption[];
};

const DAY_LABELS: Array<{ key: keyof OperatingHoursMap; label: string }> = [
  { key: "senin", label: "Senin" },
  { key: "selasa", label: "Selasa" },
  { key: "rabu", label: "Rabu" },
  { key: "kamis", label: "Kamis" },
  { key: "jumat", label: "Jumat" },
  { key: "sabtu", label: "Sabtu" },
  { key: "minggu", label: "Minggu" },
];

export function StoreProfileForm({
  store,
  districts,
  villages,
}: StoreProfileFormProps) {
  const [state, formAction, isPending] = useActionState(
    saveStoreProfileAction,
    INITIAL_SELLER_ACTION_STATE,
  );

  const initialDistrictId =
    store?.location?.districtId ?? districts[0]?.id ?? "";
  const [selectedDistrictId, setSelectedDistrictId] = useState(initialDistrictId);
  const [selectedVillageId, setSelectedVillageId] = useState(
    store?.location?.villageId ?? "",
  );
  const [addressValue, setAddressValue] = useState(
    store?.location?.addressLine ?? "",
  );
  const [postalValue, setPostalValue] = useState(
    store?.location?.postalCode ?? "",
  );
  const [logoUrlValue, setLogoUrlValue] = useState(store?.logoUrl ?? "");
  const [bannerUrlValue, setBannerUrlValue] = useState(store?.bannerUrl ?? "");
  const [latValue, setLatValue] = useState(
    store?.location?.latitude !== null && store?.location?.latitude !== undefined
      ? String(store.location.latitude)
      : "",
  );
  const [lngValue, setLngValue] = useState(
    store?.location?.longitude !== null && store?.location?.longitude !== undefined
      ? String(store.location.longitude)
      : "",
  );
  const [isLocating, setIsLocating] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);

  const filteredVillages = useMemo(
    () => villages.filter((v) => v.districtId === selectedDistrictId),
    [villages, selectedDistrictId],
  );

  const hours = store?.operatingHours ?? DEFAULT_OPERATING_HOURS;

  const handleUseCurrentLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoStatus("Browser tidak mendukung deteksi lokasi perangkat.");
      return;
    }

    setIsLocating(true);
    setGeoStatus("Mengambil koordinat & mencari alamat otomatis...");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude.toFixed(6);
        const lng = position.coords.longitude.toFixed(6);
        setLatValue(lat);
        setLngValue(lng);

        try {
          const res = await fetch(
            `/api/geocode/reverse?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`,
          );
          if (!res.ok) {
            setGeoStatus(
              "Koordinat terisi, tetapi alamat otomatis gagal dimuat. Silakan isi alamat secara manual.",
            );
            return;
          }

          const data = (await res.json()) as {
            addressLine?: string | null;
            postalCode?: string | null;
            villageName?: string | null;
            districtName?: string | null;
            cityName?: string | null;
          };

          if (data.addressLine) {
            setAddressValue(data.addressLine);
          }
          if (data.postalCode) {
            setPostalValue(data.postalCode);
          }

          const normalizeRegion = (value: string) =>
            value
              .toLowerCase()
              .replace(/^(kecamatan|kec\.?|kelurahan|kel\.?|desa)\s+/i, "")
              .trim();

          let matchedDistrictName: string | null = null;
          if (data.districtName) {
            const targetDistrict = normalizeRegion(data.districtName);
            const matchedDistrict = districts.find((d) => {
              const candidate = normalizeRegion(d.name);
              return (
                candidate === targetDistrict ||
                targetDistrict.includes(candidate) ||
                candidate.includes(targetDistrict)
              );
            });

            if (matchedDistrict) {
              setSelectedDistrictId(matchedDistrict.id);
              matchedDistrictName = matchedDistrict.name;

              if (data.villageName) {
                const targetVillage = normalizeRegion(data.villageName);
                const matchedVillage = villages.find(
                  (v) =>
                    v.districtId === matchedDistrict.id &&
                    (normalizeRegion(v.name) === targetVillage ||
                      targetVillage.includes(normalizeRegion(v.name)) ||
                      normalizeRegion(v.name).includes(targetVillage)),
                );
                if (matchedVillage) {
                  setSelectedVillageId(matchedVillage.id);
                }
              }
            }
          }

          if (matchedDistrictName) {
            setGeoStatus(
              `Koordinat, alamat, dan wilayah (${matchedDistrictName}) berhasil diisi otomatis.`,
            );
          } else {
            const detectedArea = [data.districtName, data.cityName]
              .filter(Boolean)
              .join(", ");
            setGeoStatus(
              detectedArea
                ? `Koordinat & alamat terisi otomatis (terdeteksi di ${detectedArea}). Pilih kecamatan yang tersedia di daftar.`
                : "Koordinat & alamat berhasil diisi otomatis.",
            );
          }
        } catch {
          setGeoStatus(
            "Koordinat berhasil diisi. Gagal mengambil nama alamat otomatis, silakan lengkapi secara manual.",
          );
        } finally {
          setIsLocating(false);
        }
      },
      () => {
        setIsLocating(false);
        setGeoStatus(
          "Izin lokasi ditolak atau gagal. Anda tetap bisa mengisi koordinat dan alamat secara manual.",
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <form action={formAction} className="space-y-6" noValidate>
      {state.status === "error" && state.message ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {state.message}
        </div>
      ) : null}

      {state.status === "success" && state.message ? (
        <div
          role="status"
          className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800"
        >
          {state.message}
        </div>
      ) : null}

      <div className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-neutral-900">
          Identitas & Kontak Toko
        </h2>

        <div>
          <label
            htmlFor="store-name"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Nama Toko
          </label>
          <input
            id="store-name"
            name="name"
            type="text"
            required
            defaultValue={store?.name ?? ""}
            placeholder="Contoh: Toko Sembako Berkah Cilegon"
            aria-invalid={Boolean(state.fieldErrors?.name)}
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
          {state.fieldErrors?.name ? (
            <p className="mt-1 text-xs font-medium text-red-700">
              {state.fieldErrors.name}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="store-whatsapp"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Nomor WhatsApp Toko
          </label>
          <input
            id="store-whatsapp"
            name="whatsappNumber"
            type="tel"
            required
            defaultValue={store?.whatsappNumber ?? ""}
            placeholder="081234567890"
            aria-invalid={Boolean(state.fieldErrors?.whatsappNumber)}
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
          <p className="mt-1 text-xs text-neutral-500">
            Digunakan untuk tombol WhatsApp Direct di halaman toko dan setiap produk Anda.
          </p>
          {state.fieldErrors?.whatsappNumber ? (
            <p className="mt-1 text-xs font-medium text-red-700">
              {state.fieldErrors.whatsappNumber}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="store-description"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Deskripsi Toko
          </label>
          <textarea
            id="store-description"
            name="description"
            rows={4}
            defaultValue={store?.description ?? ""}
            placeholder="Jelaskan produk utama yang dijual, layanan antar lokal, atau keunggulan toko Anda."
            className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>

        <label className="inline-flex min-h-[44px] items-center gap-2.5 text-sm font-medium text-neutral-800">
          <input
            type="checkbox"
            name="isOpenNow"
            defaultChecked={store ? store.isOpenNow : true}
            className="h-4 w-4 rounded border-neutral-300 accent-brand-600"
          />
          <span>Toko sedang buka sekarang</span>
        </label>

        <fieldset className="space-y-2 border-t border-neutral-100 pt-4">
          <legend className="text-sm font-semibold text-neutral-800">
            Layanan Pengambilan & Pengantaran Lokal
          </legend>
          <div className="flex flex-wrap gap-4">
            {[
              { value: "pickup", label: "Ambil di Toko" },
              { value: "local_delivery", label: "Antar Lokal Sekitar" },
              { value: "cod", label: "Bayar di Tempat (COD)" },
            ].map((opt) => (
              <label
                key={opt.value}
                className="inline-flex min-h-[44px] items-center gap-2 text-sm text-neutral-800"
              >
                <input
                  type="checkbox"
                  name="fulfillmentOptions"
                  value={opt.value}
                  defaultChecked={
                    store
                      ? store.fulfillmentOptions.includes(opt.value)
                      : opt.value === "pickup"
                  }
                  className="h-4 w-4 rounded border-neutral-300 accent-brand-600"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 border-t border-neutral-100 pt-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label
              htmlFor="store-logo-url"
              className="block text-sm font-semibold text-neutral-800"
            >
              Logo Toko <span className="font-normal text-neutral-500">(Opsional)</span>
            </label>
            <ImageUploadField
              id="store-logo-upload"
              label="Unggah Logo Toko"
              folder="logos"
              onUploaded={setLogoUrlValue}
            />
            <input
              id="store-logo-url"
              name="logoUrl"
              type="url"
              value={logoUrlValue}
              onChange={(event) => setLogoUrlValue(event.target.value)}
              placeholder="https://..."
              className="min-h-[40px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-xs text-neutral-900 focus:border-brand-600 focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="store-banner-url"
              className="block text-sm font-semibold text-neutral-800"
            >
              Banner Toko <span className="font-normal text-neutral-500">(Opsional)</span>
            </label>
            <ImageUploadField
              id="store-banner-upload"
              label="Unggah Banner Toko"
              folder="banners"
              onUploaded={setBannerUrlValue}
            />
            <input
              id="store-banner-url"
              name="bannerUrl"
              type="url"
              value={bannerUrlValue}
              onChange={(event) => setBannerUrlValue(event.target.value)}
              placeholder="https://..."
              className="min-h-[40px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-xs text-neutral-900 focus:border-brand-600 focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-neutral-900">
          Lokasi & Koordinat Toko
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="store-district"
              className="mb-1.5 block text-sm font-semibold text-neutral-800"
            >
              Kecamatan
            </label>
            <select
              id="store-district"
              name="districtId"
              value={selectedDistrictId}
              onChange={(event) => {
                setSelectedDistrictId(event.target.value);
                setSelectedVillageId("");
              }}
              required
              className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
            >
              <option value="">Pilih Kecamatan</option>
              {districts.map((district) => (
                <option key={district.id} value={district.id}>
                  {district.name}, {district.cityName}
                  {district.isPilot ? " (Pilot)" : ""}
                </option>
              ))}
            </select>
            {state.fieldErrors?.districtId ? (
              <p className="mt-1 text-xs font-medium text-red-700">
                {state.fieldErrors.districtId}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="store-village"
              className="mb-1.5 block text-sm font-semibold text-neutral-800"
            >
              Kelurahan <span className="font-normal text-neutral-500">(Opsional)</span>
            </label>
            <select
              id="store-village"
              name="villageId"
              value={selectedVillageId}
              onChange={(event) => setSelectedVillageId(event.target.value)}
              disabled={filteredVillages.length === 0}
              className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none disabled:bg-neutral-100"
            >
              <option value="">Pilih Kelurahan</option>
              {filteredVillages.map((village) => (
                <option key={village.id} value={village.id}>
                  {village.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="store-address"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Alamat Lengkap Toko
          </label>
          <textarea
            id="store-address"
            name="addressLine"
            rows={2}
            required
            value={addressValue}
            onChange={(event) => setAddressValue(event.target.value)}
            placeholder="Nama jalan, nomor ruko/rumah, patokan sekitar"
            className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
          {state.fieldErrors?.addressLine ? (
            <p className="mt-1 text-xs font-medium text-red-700">
              {state.fieldErrors.addressLine}
            </p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="store-postal"
              className="mb-1.5 block text-sm font-semibold text-neutral-800"
            >
              Kode Pos
            </label>
            <input
              id="store-postal"
              name="postalCode"
              type="text"
              value={postalValue}
              onChange={(event) => setPostalValue(event.target.value)}
              placeholder="42411"
              className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="store-lat"
              className="mb-1.5 block text-sm font-semibold text-neutral-800"
            >
              Latitude
            </label>
            <input
              id="store-lat"
              name="latitude"
              type="text"
              inputMode="decimal"
              value={latValue}
              onChange={(event) => setLatValue(event.target.value)}
              placeholder="-6.017400"
              className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="store-lng"
              className="mb-1.5 block text-sm font-semibold text-neutral-800"
            >
              Longitude
            </label>
            <input
              id="store-lng"
              name="longitude"
              type="text"
              inputMode="decimal"
              value={lngValue}
              onChange={(event) => setLngValue(event.target.value)}
              placeholder="106.053800"
              className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={isLocating}
            className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-300 bg-white px-4 text-sm font-semibold text-neutral-800 transition-colors hover:bg-neutral-100 disabled:bg-neutral-100 disabled:text-neutral-500"
          >
            {isLocating
              ? "Mendeteksi lokasi & alamat..."
              : "Ambil Koordinat & Alamat Saat Ini"}
          </button>
          {geoStatus ? (
            <p className="text-xs text-neutral-600">{geoStatus}</p>
          ) : null}
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-neutral-900">Jam Operasional</h2>
        <div className="space-y-2.5">
          {DAY_LABELS.map(({ key, label }) => {
            const day = hours[key];
            return (
              <div
                key={key}
                className="flex flex-col gap-2 rounded-lg border border-neutral-200 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="w-24 text-sm font-semibold text-neutral-800">
                  {label}
                </span>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="sr-only" htmlFor={`hours-${key}-open`}>
                    Jam buka {label}
                  </label>
                  <input
                    id={`hours-${key}-open`}
                    name={`hours_${key}_open`}
                    type="time"
                    defaultValue={day.open}
                    className="min-h-[40px] rounded-md border border-neutral-300 px-2.5 text-sm text-neutral-900"
                  />
                  <span className="text-xs text-neutral-500">sampai</span>
                  <label className="sr-only" htmlFor={`hours-${key}-close`}>
                    Jam tutup {label}
                  </label>
                  <input
                    id={`hours-${key}-close`}
                    name={`hours_${key}_close`}
                    type="time"
                    defaultValue={day.close}
                    className="min-h-[40px] rounded-md border border-neutral-300 px-2.5 text-sm text-neutral-900"
                  />
                  <label className="ml-2 inline-flex min-h-[40px] items-center gap-2 text-xs font-medium text-neutral-700">
                    <input
                      type="checkbox"
                      name={`hours_${key}_closed`}
                      defaultChecked={day.closed}
                      className="h-4 w-4 rounded border-neutral-300 accent-brand-600"
                    />
                    <span>Tutup</span>
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-neutral-900">
          Profil SEO Lokal <span className="font-normal text-neutral-500">(Opsional)</span>
        </h2>

        <div>
          <label
            htmlFor="store-seo-title"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Judul SEO Toko
          </label>
          <input
            id="store-seo-title"
            name="seoTitle"
            type="text"
            maxLength={70}
            defaultValue={store?.seoTitle ?? ""}
            placeholder="Contoh: Toko Sembako Berkah Jombang Cilegon"
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="store-seo-description"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Deskripsi SEO Toko
          </label>
          <textarea
            id="store-seo-description"
            name="seoDescription"
            rows={2}
            maxLength={160}
            defaultValue={store?.seoDescription ?? ""}
            placeholder="Ringkasan singkat toko untuk hasil pencarian Google (maksimal 160 karakter)."
            className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:bg-neutral-300 disabled:text-neutral-600"
        >
          {isPending
            ? "Menyimpan..."
            : store
              ? "Simpan Perubahan Toko"
              : "Buat Toko Sekarang"}
        </button>
      </div>
    </form>
  );
}
