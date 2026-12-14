import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/features/auth/components/register-form";
import {
  getCurrentUserProfile,
  sanitizeRedirectPath,
} from "@/features/auth/queries";

export const metadata: Metadata = {
  title: "Daftar Akun | Ghifar Store",
  description:
    "Buat akun gratis di Ghifar Store untuk membuka toko lokal dan memajang produk Anda tanpa komisi.",
  robots: { index: false, follow: false },
};

type RegisterPageProps = {
  searchParams: Promise<{ next?: string }>;
};

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const params = await searchParams;
  const nextPath = sanitizeRedirectPath(params.next, "/seller");

  const existingUser = await getCurrentUserProfile();
  if (existingUser && existingUser.isActive) {
    redirect(nextPath);
  }

  return (
    <section className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
        Daftar Akun Ghifar Store
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-neutral-600">
        Gratis untuk membuka toko lokal dan mengelola katalog produk Anda tanpa biaya komisi transaksi.
      </p>

      <RegisterForm nextPath={nextPath} />
    </section>
  );
}
