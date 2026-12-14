import type { ReactNode } from "react";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicHeader } from "@/components/layout/public-header";
import { getCurrentUserProfile } from "@/features/auth/queries";
import { getAvailableDistricts } from "@/features/catalog/queries";
import { WaCartDrawer } from "@/features/wa-cart/components/wa-cart-drawer";

export default async function PublicMarketplaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [user, districtsRes] = await Promise.all([
    getCurrentUserProfile(),
    getAvailableDistricts(),
  ]);

  const districts = districtsRes.ok
    ? districtsRes.data.map((d) => ({
        slug: d.slug,
        name: d.name,
        cityName: d.city_name,
      }))
    : [];

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <PublicHeader
        user={
          user
            ? { fullName: user.fullName, email: user.email, role: user.role }
            : null
        }
        districts={districts}
      />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <PublicFooter />
      <WaCartDrawer />
    </div>
  );
}
