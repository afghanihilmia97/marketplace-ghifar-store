"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  ActiveLocationPicker,
  type HeaderDistrictOption,
} from "@/features/locations/components/active-location-picker";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "Beranda" },
  { href: "/katalog", label: "Katalog" },
  { href: "/dekat-saya", label: "Dekat Saya" },
  { href: "/asisten", label: "Asisten" },
];

type HeaderUserSummary = {
  fullName: string | null;
  email: string;
  role: "customer" | "seller" | "admin";
};

type PublicHeaderProps = {
  user?: HeaderUserSummary | null;
  districts?: HeaderDistrictOption[];
};

export function PublicHeader({
  user = null,
  districts = [],
}: PublicHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = searchValue.trim();
    const target = trimmed
      ? `/katalog?q=${encodeURIComponent(trimmed)}`
      : "/katalog";
    setMenuOpen(false);
    router.push(target);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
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

        <div className="hidden lg:block">
          <ActiveLocationPicker districts={districts} />
        </div>

        <form
          onSubmit={handleSearch}
          role="search"
          aria-label="Cari produk di katalog"
          className="hidden flex-1 max-w-md md:flex"
        >
          <label htmlFor="header-search" className="sr-only">
            Cari produk atau jasa
          </label>
          <div className="flex w-full items-center rounded-lg border border-neutral-300 bg-canvas focus-within:border-brand-600 focus-within:bg-white">
            <input
              id="header-search"
              type="search"
              value={searchValue}
              onChange={(event) => setSearchValue(event.target.value)}
              placeholder="Cari produk, template, atau jasa..."
              className="min-h-[44px] w-full bg-transparent px-3.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus:outline-none"
            />
            <button
              type="submit"
              className="mr-1 inline-flex min-h-[36px] shrink-0 items-center justify-center rounded-md bg-brand-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700"
            >
              Cari
            </button>
          </div>
        </form>

        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_LINKS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-[44px] items-center rounded-lg px-3.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-brand-50 font-semibold text-brand-700"
                    : "text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900",
                )}
              >
                {item.label}
              </Link>
            );
          })}

          {user ? (
            <div className="ml-1 flex items-center gap-1.5">
              {user.role === "admin" ? (
                <Link
                  href="/admin"
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-300 bg-neutral-900 px-3.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-800"
                >
                  Admin Panel
                </Link>
              ) : null}
              <Link
                href="/seller"
                className="inline-flex min-h-[44px] items-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
              >
                Dashboard Seller
              </Link>
            </div>
          ) : (
            <div className="ml-1 flex items-center gap-1.5">
              <Link
                href="/masuk"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-sm font-semibold text-neutral-800 transition-colors hover:bg-neutral-100"
              >
                Masuk
              </Link>
              <Link
                href="/daftar"
                className="inline-flex min-h-[44px] items-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
              >
                Buka Toko
              </Link>
            </div>
          )}
        </nav>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-panel"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3.5 text-sm font-semibold text-neutral-800 transition-colors hover:bg-neutral-100 md:hidden"
        >
          <svg
            aria-hidden="true"
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            {menuOpen ? (
              <path d="M18 6 6 18M6 6l12 12" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
          <span>{menuOpen ? "Tutup" : "Menu"}</span>
        </button>
      </div>

      {menuOpen ? (
        <div
          id="mobile-nav-panel"
          className="border-t border-neutral-200 bg-white px-4 pb-5 pt-4 md:hidden"
        >
          <form
            onSubmit={handleSearch}
            role="search"
            aria-label="Cari produk di katalog"
            className="flex gap-2"
          >
            <label htmlFor="mobile-header-search" className="sr-only">
              Cari produk atau jasa
            </label>
            <input
              id="mobile-header-search"
              type="search"
              value={searchValue}
              onChange={(event) => setSearchValue(event.target.value)}
              placeholder="Cari produk atau jasa..."
              className="min-h-[44px] flex-1 rounded-lg border border-neutral-300 bg-canvas px-3.5 text-sm text-neutral-900 placeholder:text-neutral-500"
            />
            <button
              type="submit"
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Cari
            </button>
          </form>

          <nav aria-label="Navigasi seluler" className="mt-3 flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-[44px] items-center rounded-lg px-3.5 text-sm font-medium",
                    isActive
                      ? "bg-brand-50 font-semibold text-brand-700"
                      : "text-neutral-800 hover:bg-neutral-100",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}

            <div className="mt-2 flex flex-col gap-2 border-t border-neutral-200 pt-3">
              {user ? (
                <>
                  {user.role === "admin" ? (
                    <Link
                      href="/admin"
                      className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-neutral-900 px-4 text-sm font-semibold text-white hover:bg-neutral-800"
                    >
                      Admin Panel
                    </Link>
                  ) : null}
                  <Link
                    href="/seller"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700"
                  >
                    Dashboard Seller
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/masuk"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-neutral-300 bg-white px-4 text-sm font-semibold text-neutral-800 hover:bg-neutral-100"
                  >
                    Masuk ke Akun
                  </Link>
                  <Link
                    href="/daftar"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700"
                  >
                    Buka Toko Gratis
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
