"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { NotificationBell } from "@/components/ui/notification-bell";
import { logoutAction } from "@/features/auth/actions";
import type { AuthUserProfile } from "@/features/auth/types";
import { cn, getInitials } from "@/lib/utils";

type AdminShellProps = {
  user: AuthUserProfile;
  children: ReactNode;
};

const ADMIN_NAV_ITEMS = [
  { href: "/admin", label: "Ringkasan", exact: true },
  { href: "/admin/toko", label: "Toko & Verifikasi", exact: false },
  { href: "/admin/produk", label: "Moderasi Produk", exact: false },
  { href: "/admin/pengguna", label: "Pengguna", exact: false },
  { href: "/admin/analitik", label: "Analitik Pasar", exact: false },
  { href: "/admin/wilayah", label: "Wilayah & Pilot", exact: false },
  { href: "/admin/kategori", label: "Kategori", exact: false },
  { href: "/admin/koleksi", label: "Koleksi Tematik", exact: false },
  { href: "/admin/pengaturan", label: "Pengaturan", exact: false },
  { href: "/admin/audit", label: "Laporan & Audit Log", exact: false },
];

export function AdminShell({ user, children }: AdminShellProps) {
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

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="sticky top-0 z-40 border-b border-neutral-800 bg-neutral-900 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            href="/admin"
            className="inline-flex min-h-[44px] items-center gap-2.5 text-white"
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold tracking-tight text-white"
            >
              GS
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-sm font-bold tracking-tight text-white">
                Ghifar Admin
              </span>
              <span className="text-xs text-neutral-300">
                Moderasi & Konfigurasi Platform
              </span>
            </span>
          </Link>

          <div className="hidden items-center gap-2 md:flex">
            <NotificationBell dark />
            <Link
              href="/seller"
              className="inline-flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-neutral-200 transition-colors hover:bg-neutral-800 hover:text-white"
            >
              Dashboard Seller
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-neutral-200 transition-colors hover:bg-neutral-800 hover:text-white"
            >
              Lihat Marketplace
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-700 bg-neutral-800 px-3.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-700"
              >
                Keluar
              </button>
            </form>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="admin-mobile-nav"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-700 bg-neutral-800 px-3.5 text-sm font-semibold text-white hover:bg-neutral-700 md:hidden"
          >
            {mobileOpen ? "Tutup" : "Menu"}
          </button>
        </div>

        {mobileOpen ? (
          <div
            id="admin-mobile-nav"
            className="border-t border-neutral-800 bg-neutral-900 px-4 pb-5 pt-3 md:hidden"
          >
            <nav aria-label="Navigasi admin seluler" className="flex flex-col gap-1">
              {ADMIN_NAV_ITEMS.map((item) => {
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
                        ? "bg-brand-600 font-semibold text-white"
                        : "text-neutral-200 hover:bg-neutral-800",
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center rounded-lg px-3.5 text-sm font-medium text-neutral-300 hover:bg-neutral-800"
              >
                Lihat Marketplace
              </Link>
              <form action={logoutAction} className="pt-2">
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-neutral-700 bg-neutral-800 px-3.5 text-sm font-semibold text-white hover:bg-neutral-700"
                >
                  Keluar dari Akun
                </button>
              </form>
            </nav>
          </div>
        ) : null}
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 md:flex-row">
        <aside className="hidden w-64 shrink-0 md:block">
          <div className="sticky top-20 space-y-4">
            <div className="rounded-xl border border-neutral-200 bg-white p-4">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-xs font-bold text-white"
                >
                  {getInitials(user.fullName ?? user.email)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-neutral-900">
                    {user.fullName ?? "Administrator"}
                  </p>
                  <p className="truncate text-xs text-neutral-500">
                    {user.email}
                  </p>
                </div>
              </div>
            </div>

            <nav
              aria-label="Navigasi panel admin"
              className="rounded-xl border border-neutral-200 bg-white p-2"
            >
              <ul className="space-y-1">
                {ADMIN_NAV_ITEMS.map((item) => {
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
