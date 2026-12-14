export default function DistrictSeoLoading() {
  return (
    <div
      className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-10"
      aria-busy="true"
      aria-label="Memuat halaman wilayah"
    >
      <div className="h-40 animate-pulse rounded-2xl border border-neutral-200 bg-white" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="h-64 animate-pulse rounded-xl border border-neutral-200 bg-white" />
        <div className="h-64 animate-pulse rounded-xl border border-neutral-200 bg-white" />
        <div className="h-64 animate-pulse rounded-xl border border-neutral-200 bg-white" />
        <div className="h-64 animate-pulse rounded-xl border border-neutral-200 bg-white" />
      </div>
    </div>
  );
}
