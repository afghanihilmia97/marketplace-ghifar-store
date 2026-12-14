"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { NotificationBell } from "@/components/ui/notification-bell";
import { logoutAction } from "@/features/auth/actions";
import type { AuthUserProfile } from "@/features/auth/types";
import type { SellerStoreDetail } from "@/features/seller/types";
import { cn, getInitials } from "@/lib/utils";

type SellerShellProps = {
  user: AuthUserProfile;
  store: SellerStoreDetail | null;
  children: ReactNode;
};

const SELLER_NAV_ITEMS = [
  { href: "/seller", label: "Ringkasan", exact: true },
  { href: "/seller/produk", label: "Produk & Stok", exact: false },
  { href: "/seller/promo", label: "Promo Lokal", exact: false },
  { href: "/seller/toko", label: "Profil & Lokasi Toko", exact: false },
];

function getStoreStatusLabel(status: SellerStoreDetail["status"]): {
  label: string;
  className: string;
} {
  switch (status) {
    case "active":
      return {
        label: "Toko Aktif",
        className: "bg-brand-50 text-brand-700 border-brand-200",
      };
    case "pending":
      return {
        label: "Menunggu Aktivasi",
        className: "bg-amber-50 text-amber-800 border-amber-200",
      };
    case "suspended":
      return {
        label: "Ditangguhkan",
        className: "bg-red-50 text-red-800 border-red-200",
      };
  }
}

export function SellerShell({ user, store, children }: SellerShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const statusBadge = store ? getStoreStatusLabel(store.status) : null;

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/seller"
              className="inline-flex min-h-[44px] items-center gap-2.5 text-neutral-900"
            >
              <span
                aria-hidden="true"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold tracking-tight text-white"
              >
                GS
              </span>
              <span className="flex flex-col leading-tight">
                <span className="text-sm font-bold tracking-tight text-neutral-900">
                  Ghifar Seller
                </span>
                <span className="text-xs text-neutral-500">
                  {store ? store.name : "Onboarding Toko"}
                </span>
              </span>
            </Link>

            {statusBadge ? (
              <span
                className={cn(
                  "hidden rounded-md border px-2.5 py-1 text-xs font-semibold sm:inline-flex",
                  statusBadge.className,
                )}
              >
                {statusBadge.label}
              </span>
            ) : null}
          </div>

          <div className="hidden items-center gap-2 md:flex">
            <NotificationBell />
            {user.role === "admin" ? (
              <Link
                href="/admin"
                className="inline-flex min-h-[44px] items-center rounded-lg bg-neutral-900 px-3.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-800"
              >
                Admin Panel
              </Link>
            ) : null}
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
            >
              Lihat Marketplace
            </Link>
            {store && store.status === "active" ? (
              <Link
                href={`/toko/${store.slug}`}
                className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-sm font-semibold text-neutral-800 transition-colors hover:bg-neutral-100"
              >
                Halaman Toko
              </Link>
            ) : null}
            <form action={logoutAction}>
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-sm font-semibold text-neutral-800 transition-colors hover:bg-neutral-100"
              >
                Keluar
              </button>
            </form>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="seller-mobile-nav"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3.5 text-sm font-semibold text-neutral-800 hover:bg-neutral-100 md:hidden"
          >
            <span>{mobileOpen ? "Tutup" : "Menu"}</span>
          </button>
        </div>

        {mobileOpen ? (
          <div
            id="seller-mobile-nav"
            className="border-t border-neutral-200 bg-white px-4 pb-5 pt-3 md:hidden"
          >
            <nav aria-label="Navigasi seller seluler" className="flex flex-col gap-1">
              {SELLER_NAV_ITEMS.map((item) => {
                const isActive = item.exact
                  ? pathname === item.href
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
              {user.role === "admin" ? (
                <Link
                  href="/admin"
                  className="inline-flex min-h-[44px] items-center rounded-lg bg-neutral-900 px-3.5 text-sm font-semibold text-white hover:bg-neutral-800"
                >
                  Admin Panel
                </Link>
              ) : null}
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center rounded-lg px-3.5 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
              >
                Lihat Marketplace
              </Link>
              <form action={logoutAction} className="pt-2">
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-neutral-300 bg-white px-3.5 text-sm font-semibold text-neutral-800 hover:bg-neutral-100"
                >
                  Keluar dari Akun
                </button>
              </form>
            </nav>
          </div>
        ) : null}
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 md:flex-row">
        <aside className="hidden w-60 shrink-0 md:block">
          <div className="sticky top-20 space-y-4">
            <div className="rounded-xl border border-neutral-200 bg-white p-4">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700"
                >
                  {getInitials(user.fullName ?? user.email)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-neutral-900">
                    {user.fullName ?? "Pengguna"}
                  </p>
                  <p className="truncate text-xs text-neutral-500">
                    {user.email}
                  </p>
                </div>
              </div>
            </div>

            <nav
              aria-label="Navigasi dashboard seller"
              className="rounded-xl border border-neutral-200 bg-white p-2"
            >
              <ul className="space-y-1">
                {SELLER_NAV_ITEMS.map((item) => {
                  const isActive = item.exact
                    ? pathname === item.href
                    : pathname.startsWith(item.href);

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={isActive ? "page" : undefined}
                        className={cn(
                          "flex min-h-[44px] items-center rounded-lg px-3.5 text-sm font-medium transition-colors",
                          isActive
                            ? "bg-brand-50 font-semibold text-brand-700"
                            : "text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900",
                        )}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        </aside>

        <main id="main-content" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
