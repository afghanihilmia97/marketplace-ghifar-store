import { ProductGridSkeleton } from "@/components/ui/state-panels";

export default function HomeLoading() {
  return (
    <div
      role="status"
      aria-label="Memuat beranda Ghifar Store"
      className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-6 sm:py-12"
    >
      <div className="rounded-2xl border border-neutral-200 bg-white px-6 py-10 sm:px-10">
        <div className="h-4 w-36 animate-pulse rounded bg-neutral-200" />
        <div className="mt-3 h-9 w-3/4 animate-pulse rounded bg-neutral-200" />
        <div className="mt-3 h-4 w-1/2 animate-pulse rounded bg-neutral-100" />
        <div className="mt-6 h-12 max-w-xl animate-pulse rounded-lg bg-neutral-200" />
      </div>

      <div className="space-y-4">
        <div className="h-6 w-44 animate-pulse rounded bg-neutral-200" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl border border-neutral-200 bg-white"
            />
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <div className="h-6 w-44 animate-pulse rounded bg-neutral-200" />
        <ProductGridSkeleton count={6} />
      </div>
      <span className="sr-only">Memuat konten beranda...</span>
    </div>
  );
}
