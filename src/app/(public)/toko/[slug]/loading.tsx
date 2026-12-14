import { ProductGridSkeleton } from "@/components/ui/state-panels";

export default function StoreProfileLoading() {
  return (
    <div
      role="status"
      aria-label="Memuat profil toko"
      className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-10"
    >
      <div className="h-4 w-48 animate-pulse rounded bg-neutral-200" />
      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        <div className="h-28 w-full animate-pulse bg-neutral-200" />
        <div className="p-6 sm:p-8">
          <div className="h-7 w-56 animate-pulse rounded bg-neutral-200" />
          <div className="mt-2 h-4 w-80 max-w-full animate-pulse rounded bg-neutral-100" />
        </div>
      </div>
      <ProductGridSkeleton count={3} />
      <span className="sr-only">Memuat profil toko dari Supabase...</span>
    </div>
  );
}
