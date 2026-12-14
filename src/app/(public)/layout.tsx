import type { ReactNode } from "react";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicHeader } from "@/components/layout/public-header";
import { getCurrentUserProfile } from "@/features/auth/queries";

export default async function PublicMarketplaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getCurrentUserProfile();

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <PublicHeader
        user={
          user
            ? { fullName: user.fullName, email: user.email, role: user.role }
            : null
        }
      />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <PublicFooter />
    </div>
  );
}
