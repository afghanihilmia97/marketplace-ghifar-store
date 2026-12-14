"use client";

import { ErrorState } from "@/components/ui/state-panels";

export default function PublicError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <ErrorState
        title="Terjadi kesalahan saat memuat halaman"
        message={
          error.message ||
          "Silakan coba muat ulang halaman atau periksa koneksi Supabase Anda."
        }
        onRetry={reset}
      />
    </div>
  );
}
