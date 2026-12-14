import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/features/auth/components/login-form";
import {
  getCurrentUserProfile,
  sanitizeRedirectPath,
} from "@/features/auth/queries";

export const metadata: Metadata = {
  title: "Masuk Akun | Ghifar Store",
  description:
    "Masuk ke akun Ghifar Store untuk mengelola toko lokal, produk, stok, dan profil usaha Anda.",
  robots: { index: false, follow: false },
};

type LoginPageProps = {
  searchParams: Promise<{ next?: string; error?: string }>;
};

function mapQueryError(code: string | undefined): string | null {
  switch (code) {
    case "akun-nonaktif":
      return "Akun Anda sedang dinonaktifkan. Hubungi admin Ghifar Store untuk bantuan.";
    case "konfirmasi-gagal":
      return "Tautan konfirmasi email tidak valid atau sudah kedaluwarsa. Silakan masuk atau daftar ulang.";
    case "konfigurasi":
      return "Konfigurasi autentikasi server belum siap.";
    default:
      return null;
  }
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = sanitizeRedirectPath(params.next, "/seller");

  const existingUser = await getCurrentUserProfile();
  if (existingUser && existingUser.isActive) {
    redirect(nextPath);
  }

  return (
    <section className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
        Masuk ke Ghifar Store
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-neutral-600">
        Kelola toko lokal, perbarui stok harian, dan hubungkan pembeli di sekitar Anda lewat WhatsApp.
      </p>

      <LoginForm
        nextPath={nextPath}
        initialError={mapQueryError(params.error)}
      />
    </section>
  );
}
