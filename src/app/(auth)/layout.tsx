import Link from "next/link";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2.5 text-neutral-900"
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold tracking-tight text-white"
            >
              GS
            </span>
            <span className="text-base font-bold tracking-tight">
              Ghifar Store
            </span>
          </Link>

          <Link
            href="/katalog"
            className="inline-flex min-h-[44px] items-center rounded-lg px-3.5 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
          >
            Lihat Katalog
          </Link>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-10 sm:px-6"
      >
        {children}
      </main>

      <footer className="border-t border-neutral-200 bg-white py-5 text-center text-xs text-neutral-600">
        Ghifar Store. Belanja Dekat, Temukan Toko Sekitar.
      </footer>
    </div>
  );
}
