import Link from "next/link";
import { getAdminOverviewStats } from "@/features/admin/queries";
import { requireAdminUser } from "@/features/auth/queries";

export default async function AdminOverviewPage() {
  await requireAdminUser("/admin");
  const stats = await getAdminOverviewStats();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          Ringkasan Admin Ghifar Store
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Pantau antrean aktivasi toko, verifikasi seller, moderasi produk, dan konfigurasi wilayah aktif.
        </p>
      </div>

      <section aria-labelledby="admin-action-queue" className="space-y-3">
        <h2
          id="admin-action-queue"
          className="text-base font-bold text-neutral-900"
        >
          Antrean Perlu Tinjauan
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Link
            href="/admin/toko"
            className="rounded-xl border border-amber-200 bg-amber-50 p-5 transition-colors hover:border-amber-400"
          >
            <p className="text-xs font-semibold text-amber-800">
              Toko Menunggu Aktivasi
            </p>
            <p className="mt-1 text-3xl font-bold text-amber-900">
              {stats.pendingStores}
            </p>
            <p className="mt-2 text-xs text-amber-800">
              Buka daftar toko untuk aktivasi
            </p>
          </Link>

          <Link
            href="/admin/toko"
            className="rounded-xl border border-brand-200 bg-brand-50 p-5 transition-colors hover:border-brand-600"
          >
            <p className="text-xs font-semibold text-brand-800">
              Pengajuan Verifikasi Seller
            </p>
            <p className="mt-1 text-3xl font-bold text-brand-950">
              {stats.pendingVerifications}
            </p>
            <p className="mt-2 text-xs text-brand-800">
              Tinjau dokumen & lencana terverifikasi
            </p>
          </Link>

          <Link
            href="/admin/audit"
            className="rounded-xl border border-neutral-200 bg-white p-5 transition-colors hover:border-neutral-400"
          >
            <p className="text-xs font-semibold text-neutral-600">
              Laporan Penyalahgunaan Terbuka
            </p>
            <p className="mt-1 text-3xl font-bold text-neutral-900">
              {stats.openReports}
            </p>
            <p className="mt-2 text-xs text-neutral-600">
              Lihat laporan & riwayat audit log
            </p>
          </Link>
        </div>
      </section>

      <section aria-labelledby="admin-platform-stats" className="space-y-3">
        <h2
          id="admin-platform-stats"
          className="text-base font-bold text-neutral-900"
        >
          Statistik Platform (Data Nyata)
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-xs font-medium text-neutral-500">Total Pengguna</p>
            <p className="mt-1 text-2xl font-bold text-neutral-900">
              {stats.totalUsers}
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-xs font-medium text-neutral-500">
              Toko Aktif / Total
            </p>
            <p className="mt-1 text-2xl font-bold text-brand-700">
              {stats.activeStores} / {stats.totalStores}
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-xs font-medium text-neutral-500">
              Produk Tayang / Total
            </p>
            <p className="mt-1 text-2xl font-bold text-neutral-900">
              {stats.publishedProducts} / {stats.totalProducts}
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-xs font-medium text-neutral-500">
              Kecamatan & Kategori Aktif
            </p>
            <p className="mt-1 text-2xl font-bold text-neutral-900">
              {stats.activeDistricts} / {stats.activeCategories}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
