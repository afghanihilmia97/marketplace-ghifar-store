"use client";

export default function AdminError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section
      role="alert"
      className="rounded-2xl border border-red-200 bg-white p-6 sm:p-8"
    >
      <h1 className="text-xl font-bold text-neutral-900">
        Gagal memuat halaman Admin
      </h1>
      <p className="mt-2 text-sm text-neutral-600">
        Terjadi kendala saat mengambil data panel admin. Silakan coba muat ulang.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700"
      >
        Coba Lagi
      </button>
    </section>
  );
}
