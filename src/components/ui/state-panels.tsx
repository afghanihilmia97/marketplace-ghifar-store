"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { DataErrorCode } from "@/features/catalog/types";

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
}: EmptyStateProps) {
  return (
    <div
      role="status"
      className="rounded-xl border border-neutral-200 bg-white px-6 py-10 text-center"
    >
      <div
        aria-hidden="true"
        className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-neutral-200 bg-canvas text-neutral-600"
      >
        <svg
          className="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
        >
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
          <path d="M3.27 6.96 12 12.01l8.73-5.05" />
          <path d="M12 22.08V12" />
        </svg>
      </div>
      <h3 className="mt-4 text-base font-semibold text-neutral-900">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-neutral-600">
        {description}
      </p>
      {actionLabel && actionHref ? (
        <div className="mt-5">
          <Link
            href={actionHref}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
          >
            {actionLabel}
          </Link>
        </div>
      ) : null}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  code?: DataErrorCode;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Data belum dapat dimuat",
  message,
  code,
  onRetry,
}: ErrorStateProps) {
  const router = useRouter();

  const handleRetry = () => {
    if (onRetry) {
      onRetry();
    } else {
      router.refresh();
    }
  };

  return (
    <div
      role="alert"
      className="rounded-xl border border-red-200 bg-red-50/70 px-6 py-7"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-red-800">
            {code === "UNCONFIGURED"
              ? "Konfigurasi Database Diperlukan"
              : "Gangguan Koneksi Data"}
          </p>
          <h3 className="mt-1 text-base font-semibold text-neutral-900">
            {title}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-neutral-700">
            {message}
          </p>
        </div>
        <button
          type="button"
          onClick={handleRetry}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg border border-red-300 bg-white px-4 py-2.5 text-sm font-semibold text-red-800 transition-colors hover:bg-red-100"
        >
          Muat Ulang
        </button>
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-label="Memuat daftar produk"
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-xl border border-neutral-200 bg-white"
        >
          <div className="aspect-[4/3] w-full animate-pulse bg-neutral-200" />
          <div className="space-y-3 p-4">
            <div className="h-3 w-24 animate-pulse rounded bg-neutral-200" />
            <div className="h-5 w-4/5 animate-pulse rounded bg-neutral-200" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-neutral-100" />
            <div className="flex items-center justify-between pt-2">
              <div className="h-5 w-28 animate-pulse rounded bg-neutral-200" />
              <div className="h-4 w-20 animate-pulse rounded bg-neutral-100" />
            </div>
          </div>
        </div>
      ))}
      <span className="sr-only">Memuat daftar produk dari Supabase...</span>
    </div>
  );
}
