import { requireAuthenticatedUser } from "@/features/auth/queries";
import { StoreProfileForm } from "@/features/seller/components/store-profile-form";
import { VerificationForm } from "@/features/seller/components/verification-form";
import {
  getActiveDistrictsAndVillages,
  getSellerStore,
} from "@/features/seller/queries";

export default async function SellerStorePage() {
  const user = await requireAuthenticatedUser("/seller/toko");
  const [store, { districts, villages }] = await Promise.all([
    getSellerStore(user.id),
    getActiveDistrictsAndVillages(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          {store ? "Profil & Lokasi Toko" : "Buka Toko di Ghifar Store"}
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          {store
            ? "Perbarui identitas toko, nomor WhatsApp, alamat wilayah, dan jam operasional Anda."
            : "Lengkapi data toko Anda di bawah ini untuk mulai berjualan secara lokal tanpa komisi."}
        </p>
      </div>

      <StoreProfileForm
        store={store}
        districts={districts}
        villages={villages}
      />

      {store ? <VerificationForm store={store} /> : null}
    </div>
  );
}
