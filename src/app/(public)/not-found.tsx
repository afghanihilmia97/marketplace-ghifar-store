import Link from "next/link";

export default function PublicNotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
        404
      </p>
      <h1 className="mt-2 text-2xl font-bold text-neutral-900">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-neutral-600">
        Produk atau toko yang Anda cari mungkin sudah tidak tersedia atau alamat
        tautannya berubah.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/katalog"
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Buka Katalog Produk
        </Link>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-neutral-300 bg-white px-5 text-sm font-semibold text-neutral-900 hover:bg-neutral-50"
        >
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}
