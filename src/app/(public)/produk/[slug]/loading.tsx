export default function ProductDetailLoading() {
  return (
    <div
      role="status"
      aria-label="Memuat detail produk"
      className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-10"
    >
      <div className="h-4 w-64 animate-pulse rounded bg-neutral-200" />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="aspect-[4/3] w-full animate-pulse rounded-xl bg-neutral-200" />
        <div className="space-y-4 rounded-xl border border-neutral-200 bg-white p-6">
          <div className="h-5 w-32 animate-pulse rounded bg-neutral-200" />
          <div className="h-8 w-4/5 animate-pulse rounded bg-neutral-200" />
          <div className="h-9 w-40 animate-pulse rounded bg-neutral-200" />
          <div className="h-12 w-full animate-pulse rounded-lg bg-neutral-200" />
        </div>
      </div>
      <span className="sr-only">Memuat detail produk dari Supabase...</span>
    </div>
  );
}
