import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { requireAdminUser } from "@/features/auth/queries";

export const metadata: Metadata = {
  title: "Admin Panel | Ghifar Store",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const admin = await requireAdminUser("/admin");

  return <AdminShell user={admin}>{children}</AdminShell>;
}
