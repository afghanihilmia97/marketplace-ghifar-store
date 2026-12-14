export default function SellerLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat dashboard seller">
      <div className="h-28 animate-pulse rounded-2xl border border-neutral-200 bg-white" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="h-24 animate-pulse rounded-xl border border-neutral-200 bg-white" />
        <div className="h-24 animate-pulse rounded-xl border border-neutral-200 bg-white" />
        <div className="h-24 animate-pulse rounded-xl border border-neutral-200 bg-white" />
        <div className="h-24 animate-pulse rounded-xl border border-neutral-200 bg-white" />
      </div>
      <div className="h-56 animate-pulse rounded-2xl border border-neutral-200 bg-white" />
    </div>
  );
}
