export default function NearYouLoading() {
  return (
    <div
      className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-10"
      aria-busy="true"
      aria-label="Memuat Ghifar Near You"
    >
      <div className="space-y-2">
        <div className="h-8 w-52 animate-pulse rounded-lg bg-neutral-200" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded bg-neutral-100" />
      </div>
      <div className="h-24 animate-pulse rounded-2xl border border-neutral-200 bg-white" />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-[380px] animate-pulse rounded-2xl border border-neutral-200 bg-neutral-100 sm:h-[460px] lg:col-span-7" />
        <div className="space-y-3 lg:col-span-5">
          <div className="h-28 animate-pulse rounded-xl border border-neutral-200 bg-white" />
          <div className="h-28 animate-pulse rounded-xl border border-neutral-200 bg-white" />
          <div className="h-28 animate-pulse rounded-xl border border-neutral-200 bg-white" />
        </div>
      </div>
    </div>
  );
}
