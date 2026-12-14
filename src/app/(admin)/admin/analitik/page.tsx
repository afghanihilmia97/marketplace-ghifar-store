import { getAdminAnalyticsData } from "@/features/admin/queries";
import { requireAdminUser } from "@/features/auth/queries";

export default async function AdminAnalyticsPage() {
  await requireAdminUser("/admin/analitik");
  const data = await getAdminAnalyticsData();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Analitik Pasar & Pencarian
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Data interaksi nyata dari pengunjung. Catatan: Klik WhatsApp adalah minat beli, bukan transaksi selesai.
          </p>
        </div>
        <a
          href="/api/export/csv?type=admin_searches"
          className="inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-4 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
        >
          Export CSV Pencarian
        </a>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <p className="text-xs font-medium text-neutral-500">Kunjungan Toko</p>
          <p className="mt-1 text-2xl font-bold text-neutral-900">
            {data.totalStoreViews}
          </p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <p className="text-xs font-medium text-neutral-500">
            Kunjungan Produk
          </p>
          <p className="mt-1 text-2xl font-bold text-neutral-900">
            {data.totalProductViews}
          </p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <p className="text-xs font-medium text-neutral-500">
            Klik Tombol WhatsApp
          </p>
          <p className="mt-1 text-2xl font-bold text-whatsapp-600">
            {data.totalWhatsappClicks}
          </p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <p className="text-xs font-medium text-neutral-500">
            Klik Arah Peta
          </p>
          <p className="mt-1 text-2xl font-bold text-neutral-900">
            {data.totalMapClicks}
          </p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <p className="text-xs font-medium text-neutral-500">
            Pencarian Katalog Tercatat
          </p>
          <p className="mt-1 text-2xl font-bold text-neutral-900">
            {data.totalCatalogSearches}
          </p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <p className="text-xs font-medium text-neutral-500">
            Pencarian Asisten Belanja
          </p>
          <p className="mt-1 text-2xl font-bold text-brand-700">
            {data.totalAiSearches}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-3">
          <h2 className="text-base font-bold text-neutral-900">
            Kata Kunci Paling Dicari
          </h2>
          {data.topQueries.length === 0 ? (
            <p className="text-sm text-neutral-600">
              Belum ada data pencarian katalog yang tercatat.
            </p>
          ) : (
            <ul className="divide-y divide-neutral-100 text-sm">
              {data.topQueries.map((item) => (
                <li
                  key={item.query}
                  className="flex items-center justify-between py-2"
                >
                  <span className="font-medium text-neutral-900">
                    {item.query}
                  </span>
                  <span className="rounded-md bg-neutral-100 px-2 py-0.5 text-xs font-semibold text-neutral-700">
                    {item.count}x
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-amber-200 bg-white p-5 space-y-3">
          <h2 className="text-base font-bold text-neutral-900">
            Pencarian Tanpa Hasil (Peluang Seller Baru)
          </h2>
          <p className="text-xs text-neutral-600">
            Kata kunci yang dicari pembeli namun belum ada produknya di katalog.
          </p>
          {data.zeroResultQueries.length === 0 ? (
            <p className="text-sm text-neutral-600">
              Belum ada pencarian tanpa hasil yang tercatat.
            </p>
          ) : (
            <ul className="divide-y divide-neutral-100 text-sm">
              {data.zeroResultQueries.map((item) => (
                <li
                  key={item.query}
                  className="flex items-center justify-between py-2"
                >
                  <span className="font-medium text-neutral-900">
                    {item.query}
                  </span>
                  <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                    {item.count}x
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
