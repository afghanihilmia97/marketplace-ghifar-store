import Link from "next/link";
import { requireAuthenticatedUser } from "@/features/auth/queries";
import { toggleStoreOpenAction } from "@/features/seller/actions";
import {
  getSellerDashboardStats,
  getSellerStore,
} from "@/features/seller/queries";
import { formatStoreLocation } from "@/lib/utils";

type SellerDashboardPageProps = {
  searchParams: Promise<{ created?: string }>;
};

export default async function SellerDashboardPage({
  searchParams,
}: SellerDashboardPageProps) {
  const params = await searchParams;
  const user = await requireAuthenticatedUser("/seller");
  const store = await getSellerStore(user.id);

  if (!store) {
    return (
      <div className="space-y-6">
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Selamat Datang di Ghifar Seller
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-600">
            Akun Anda sudah aktif. Lengkapi profil dan lokasi toko untuk mulai memajang produk lokal Anda di Ghifar Store. Pendaftaran dan pengelolaan toko gratis tanpa komisi transaksi.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/seller/toko"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
            >
              Buat Profil Toko Sekarang
            </Link>
            <Link
              href="/katalog"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-neutral-300 bg-white px-4 text-sm font-semibold text-neutral-800 transition-colors hover:bg-neutral-100"
            >
              Lihat Katalog Publik
            </Link>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-neutral-900">
              1. Lengkapi Profil & Wilayah
            </h2>
            <p className="mt-1.5 text-sm text-neutral-600">
              Isi nama toko, nomor WhatsApp aktif, kecamatan/kelurahan, dan jam operasional.
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-neutral-900">
              2. Tambah Produk & Stok
            </h2>
            <p className="mt-1.5 text-sm text-neutral-600">
              Unggah produk lengkap dengan harga Rupiah, foto, dan status ketersediaan stok harian.
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-neutral-900">
              3. Transaksi Langsung via WhatsApp
            </h2>
            <p className="mt-1.5 text-sm text-neutral-600">
              Pembeli di sekitar Anda langsung menghubungi WhatsApp toko tanpa potongan komisi.
            </p>
          </div>
        </section>
      </div>
    );
  }

  const stats = await getSellerDashboardStats(store.id);
  const locationText = formatStoreLocation(
    store.location?.districtName,
    store.location?.cityName,
  );

  const checklist = [
    { label: "Nomor WhatsApp aktif", done: Boolean(store.whatsappNumber) },
    { label: "Alamat & wilayah terisi", done: Boolean(store.location?.addressLine) },
    {
      label: "Koordinat GPS terpasang",
      done:
        store.location?.latitude !== null &&
        store.location?.longitude !== null &&
        store.location !== null,
    },
    { label: "Logo toko diunggah", done: Boolean(store.logoUrl) },
    { label: "Minimal 1 produk tayang", done: stats.publishedProducts > 0 },
  ];
  const completenessPercent = Math.round(
    (checklist.filter((c) => c.done).length / checklist.length) * 100,
  );

  return (
    <div className="space-y-6">
      {params.created === "1" ? (
        <div
          role="status"
          className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800"
        >
          Toko Anda berhasil dibuat. Anda sudah dapat menambahkan produk sambil menunggu aktivasi admin.
        </div>
      ) : null}

      <section className="rounded-2xl border border-neutral-200 bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
              {store.name}
            </h1>
            <p className="mt-1 text-sm text-neutral-600">
              {locationText ?? "Lokasi kecamatan belum dipilih"}
              {store.whatsappNumber ? ` | WhatsApp: +${store.whatsappNumber}` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <form action={toggleStoreOpenAction}>
              <input
                type="hidden"
                name="nextOpen"
                value={store.isOpenNow ? "false" : "true"}
              />
              <button
                type="submit"
                className={
                  store.isOpenNow
                    ? "inline-flex min-h-[44px] items-center rounded-lg border border-brand-200 bg-brand-50 px-4 text-sm font-semibold text-brand-800 transition-colors hover:bg-brand-100"
                    : "inline-flex min-h-[44px] items-center rounded-lg border border-neutral-300 bg-neutral-100 px-4 text-sm font-semibold text-neutral-800 transition-colors hover:bg-neutral-200"
                }
              >
                {store.isOpenNow ? "Status: Sedang Buka" : "Status: Sedang Tutup"}
              </button>
            </form>

            <Link
              href="/seller/produk/baru"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
            >
              Tambah Produk
            </Link>
          </div>
        </div>

        {store.status === "pending" ? (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <p className="font-semibold">Toko menunggu aktivasi admin</p>
            <p className="mt-1 text-amber-800">
              Anda tetap dapat menambah produk dan melengkapi profil sekarang. Halaman toko akan tampil di katalog publik setelah diaktifkan admin.
            </p>
          </div>
        ) : null}

        {store.status === "suspended" ? (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            <p className="font-semibold">Toko sedang ditangguhkan</p>
            <p className="mt-1 text-red-800">
              Produk Anda sementara tidak tampil di katalog publik. Hubungi admin untuk informasi lebih lanjut.
            </p>
          </div>
        ) : null}

        {stats.staleStockProducts > 0 ? (
          <div className="mt-4 flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold">
                Pengingat Konfirmasi Stok ({stats.staleStockProducts} produk)
              </p>
              <p className="mt-0.5 text-xs text-amber-800">
                Ada produk yang stoknya sudah lebih dari 7 hari belum dikonfirmasi. Perbarui agar pembeli melihat info stok akurat.
              </p>
            </div>
            <Link
              href="/seller/produk"
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-lg border border-amber-300 bg-white px-3.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
            >
              Perbarui Stok
            </Link>
          </div>
        ) : null}
      </section>

      <section aria-labelledby="catalog-summary-heading" className="space-y-3">
        <h2
          id="catalog-summary-heading"
          className="text-base font-bold text-neutral-900"
        >
          Ringkasan Katalog
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-xs font-medium text-neutral-500">Total Produk</p>
            <p className="mt-1 text-2xl font-bold text-neutral-900">
              {stats.totalProducts}
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-xs font-medium text-neutral-500">Produk Tayang</p>
            <p className="mt-1 text-2xl font-bold text-brand-700">
              {stats.publishedProducts}
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-xs font-medium text-neutral-500">Draf</p>
            <p className="mt-1 text-2xl font-bold text-neutral-900">
              {stats.draftProducts}
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-xs font-medium text-neutral-500">
              Stok Terbatas / Habis
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-700">
              {stats.lowOrOutStockProducts}
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="analytics-summary-heading" className="space-y-3">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h2
            id="analytics-summary-heading"
            className="text-base font-bold text-neutral-900"
          >
            Aktivitas Pengunjung
          </h2>
          <p className="text-xs text-neutral-500">
            Catatan: Klik WhatsApp adalah minat hubungi penjual, bukan konfirmasi transaksi selesai.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-xs font-medium text-neutral-500">
              Kunjungan Profil Toko
            </p>
            <p className="mt-1 text-2xl font-bold text-neutral-900">
              {stats.storeViews}
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-xs font-medium text-neutral-500">
              Kunjungan Produk
            </p>
            <p className="mt-1 text-2xl font-bold text-neutral-900">
              {stats.productViews}
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-xs font-medium text-neutral-500">
              Klik Tombol WhatsApp
            </p>
            <p className="mt-1 text-2xl font-bold text-whatsapp-600">
              {stats.whatsappClicks}
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-xs font-medium text-neutral-500">
              Klik Arah Peta
            </p>
            <p className="mt-1 text-2xl font-bold text-neutral-900">
              {stats.mapDirectionClicks}
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-neutral-200 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-neutral-900">
              Skor Kelengkapan & SEO Toko
            </h2>
            <span className="rounded-md bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700">
              {completenessPercent}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100">
            <div
              className="h-full bg-brand-600 transition-all"
              style={{ width: `${completenessPercent}%` }}
            />
          </div>
          <ul className="space-y-1.5 text-xs">
            {checklist.map((item) => (
              <li
                key={item.label}
                className={
                  item.done ? "text-brand-800 font-medium" : "text-neutral-600"
                }
              >
                {item.done ? "[Selesai] " : "[Belum] "}
                {item.label}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-5 space-y-3">
          <h2 className="text-base font-bold text-neutral-900">
            QR Code Katalog & Referral UMKM
          </h2>
          <p className="text-xs text-neutral-600">
            Cetak QR Code katalog toko untuk ditempel di kasir/gerobak, atau ajak toko tetangga bergabung menggunakan kode rujukan Anda.
          </p>
          {store.referralCode ? (
            <p className="rounded-lg border border-neutral-200 bg-canvas px-3 py-2 text-xs text-neutral-800">
              Kode Referral Toko:{" "}
              <strong className="font-mono text-brand-800">
                {store.referralCode}
              </strong>
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2 pt-1">
            {store.status === "active" ? (
              <Link
                href={`/toko/${store.slug}/cetak`}
                className="inline-flex min-h-[40px] items-center rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700"
              >
                Buka QR Code & Cetak Katalog PDF
              </Link>
            ) : (
              <span className="text-xs text-neutral-500">
                QR Code siap cetak aktif otomatis setelah toko disetujui admin.
              </span>
            )}
            <a
              href="/api/export/csv?type=seller_products"
              className="inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
            >
              Unduh CSV Produk
            </a>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/seller/produk"
          className="rounded-xl border border-neutral-200 bg-white p-5 transition-colors hover:border-brand-600"
        >
          <h3 className="text-base font-semibold text-neutral-900">
            Kelola Produk & Konfirmasi Stok
          </h3>
          <p className="mt-1 text-sm text-neutral-600">
            Tambah produk baru, ubah harga, dan perbarui stok harian agar pembeli melihat ketersediaan terbaru.
          </p>
        </Link>

        <Link
          href="/seller/toko"
          className="rounded-xl border border-neutral-200 bg-white p-5 transition-colors hover:border-brand-600"
        >
          <h3 className="text-base font-semibold text-neutral-900">
            Profil Toko, Alamat & Verifikasi
          </h3>
          <p className="mt-1 text-sm text-neutral-600">
            Atur jam buka, titik koordinat peta, informasi SEO lokal, dan pengajuan verifikasi toko.
          </p>
        </Link>
      </section>
    </div>
  );
}
