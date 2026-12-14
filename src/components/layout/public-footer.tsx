import Link from "next/link";

export function PublicFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-sm font-bold text-neutral-900">Ghifar Store</p>
          <p className="mt-1 text-sm text-neutral-600">
            Marketplace produk digital, fisik, dan jasa dari toko lokal terverifikasi.
          </p>
        </div>

        <nav aria-label="Navigasi footer" className="flex flex-wrap gap-2">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900"
          >
            Beranda
          </Link>
          <Link
            href="/katalog"
            className="inline-flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900"
          >
            Katalog Produk
          </Link>
          <Link
            href="/dekat-saya"
            className="inline-flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900"
          >
            Dekat Saya
          </Link>
          <Link
            href="/asisten"
            className="inline-flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900"
          >
            Asisten Belanja
          </Link>
          <Link
            href="/favorit"
            className="inline-flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900"
          >
            Favorit
          </Link>
          <Link
            href="/api/health"
            className="inline-flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900"
          >
            Status Sistem
          </Link>
        </nav>
      </div>
      <div className="border-t border-neutral-200/80 px-4 py-4 text-center text-xs text-neutral-600 sm:px-6">
        &copy; {year} Ghifar Store. Seluruh data produk dan toko disajikan langsung dari Supabase.
      </div>
    </footer>
  );
}
