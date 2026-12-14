import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/ui/print-button";
import { getStoreBySlug } from "@/features/catalog/queries";
import { getEnvStatus } from "@/lib/env";
import { formatIdr, formatStoreLocation } from "@/lib/utils";

export const dynamic = "force-dynamic";

type PrintCatalogPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function StorePrintCatalogPage({
  params,
}: PrintCatalogPageProps) {
  const { slug } = await params;
  const result = await getStoreBySlug(slug);
  if (!result.ok || !result.data) {
    notFound();
  }

  const { store, products } = result.data;
  const siteUrl = getEnvStatus().appUrl.replace(/\/$/, "");
  const storeUrl = `${siteUrl}/toko/${store.slug}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(storeUrl)}`;
  const location = formatStoreLocation(store.district_name, store.city_name);

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 print:max-w-none print:p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={`/toko/${store.slug}`}
          className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-300 bg-white px-4 text-sm font-semibold text-neutral-800 hover:bg-neutral-100"
        >
          Kembali ke Profil Toko
        </Link>
        <PrintButton label="Cetak Brosur / Simpan PDF" />
      </div>

      <article className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 print:border-0 print:p-4">
        <header className="flex flex-col gap-6 border-b border-neutral-200 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-brand-700">
              Katalog Resmi Ghifar Store
            </p>
            <h1 className="text-2xl font-bold text-neutral-900 sm:text-3xl">
              {store.name}
            </h1>
            <p className="text-sm text-neutral-600">
              {location ?? "Toko Lokal Terverifikasi"}
              {store.whatsapp_number ? ` | WhatsApp: +${store.whatsapp_number}` : ""}
            </p>
            {store.description ? (
              <p className="max-w-xl text-xs leading-relaxed text-neutral-600">
                {store.description}
              </p>
            ) : null}
          </div>

          <div className="flex shrink-0 flex-col items-center rounded-xl border border-neutral-200 bg-canvas p-3 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrUrl}
              alt={`QR Code Katalog ${store.name}`}
              width={140}
              height={140}
              className="h-36 w-36 rounded bg-white p-1"
            />
            <p className="mt-2 text-[11px] font-semibold text-neutral-800">
              Scan untuk lihat stok & order WA
            </p>
            <p className="max-w-[160px] truncate text-[10px] text-neutral-500">
              {storeUrl}
            </p>
          </div>
        </header>

        <section className="mt-6 space-y-3">
          <h2 className="text-base font-bold text-neutral-900">
            Daftar Produk ({products.length})
          </h2>
          {products.length === 0 ? (
            <p className="text-sm text-neutral-600">
              Belum ada produk tayang di toko ini.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-neutral-200 text-xs font-semibold text-neutral-700">
                <tr>
                  <th className="py-2 pr-3">Nama Produk</th>
                  <th className="py-2 pr-3">Kategori</th>
                  <th className="py-2 text-right">Harga</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-xs">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-3 font-semibold text-neutral-900">
                      {p.title}
                    </td>
                    <td className="py-2.5 pr-3 text-neutral-600">
                      {p.category.name}
                    </td>
                    <td className="whitespace-nowrap py-2.5 text-right font-bold text-brand-700">
                      {formatIdr(p.price_idr)} / {p.unit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <footer className="mt-8 border-t border-neutral-200 pt-4 text-center text-[11px] text-neutral-500">
          Belanja Dekat, Temukan Toko Sekitar di Ghifar Store ({siteUrl})
        </footer>
      </article>
    </div>
  );
}
