import type { Metadata } from "next";
import type { ReactNode } from "react";
import { requireAuthenticatedUser } from "@/features/auth/queries";
import { SellerShell } from "@/features/seller/components/seller-shell";
import { getSellerStore } from "@/features/seller/queries";

export const metadata: Metadata = {
  title: "Dashboard Seller | Ghifar Store",
  robots: { index: false, follow: false },
};

export default async function SellerLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireAuthenticatedUser("/seller");
  const store = await getSellerStore(user.id);

  return (
    <SellerShell user={user} store={store}>
      {children}
    </SellerShell>
  );
}
