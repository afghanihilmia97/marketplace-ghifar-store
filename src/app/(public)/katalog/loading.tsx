import { ProductGridSkeleton } from "@/components/ui/state-panels";

export default function CatalogLoading() {
  return (
    <div
      role="status"
      aria-label="Memuat halaman katalog"
      className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10"
    >
      <div className="border-b border-neutral-200 pb-6">
        <div className="h-8 w-48 animate-pulse rounded bg-neutral-200" />
        <div className="mt-2 h-4 w-80 max-w-full animate-pulse rounded bg-neutral-100" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <div className="h-96 animate-pulse rounded-xl border border-neutral-200 bg-white" />
        <ProductGridSkeleton count={6} />
      </div>
      <span className="sr-only">Memuat katalog produk...</span>
    </div>
  );
}
