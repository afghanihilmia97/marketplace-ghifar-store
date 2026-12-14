import Link from "next/link";
import { requireAuthenticatedUser } from "@/features/auth/queries";
import {
  deletePromotionAction,
  togglePromotionAction,
} from "@/features/promotions/actions";
import { PromotionForm } from "@/features/promotions/components/promotion-form";
import { getSellerPromotions } from "@/features/promotions/queries";
import { getSellerStore } from "@/features/seller/queries";

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export default async function SellerPromoPage() {
  const user = await requireAuthenticatedUser("/seller/promo");
  const store = await getSellerStore(user.id);

  if (!store) {
    return (
      <section className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          Promo Lokal Toko
        </h1>
        <p className="mt-2 text-sm text-neutral-600">
          Buat profil toko terlebih dahulu sebelum menambahkan promo lokal.
        </p>
        <div className="mt-5">
          <Link
            href="/seller/toko"
            className="inline-flex min-h-[44px] items-center rounded-lg bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Buat Profil Toko
          </Link>
        </div>
      </section>
    );
  }

  const promos = await getSellerPromotions(store.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          Promo Lokal Toko
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Tarik pembeli sekitar {store.name} dengan promo diskon harian atau gratis antar lokal.
        </p>
      </div>

      <PromotionForm />

      <section className="space-y-3">
        <h2 className="text-base font-bold text-neutral-900">
          Daftar Promo Anda ({promos.length})
        </h2>

        {promos.length === 0 ? (
          <div className="rounded-xl border border-neutral-200 bg-white p-6 text-sm text-neutral-600">
            Belum ada promo lokal yang dibuat.
          </div>
        ) : (
          <div className="space-y-3">
            {promos.map((promo) => (
              <article
                key={promo.id}
                className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {promo.discountLabel ? (
                      <span className="rounded-md border border-brand-200 bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
                        {promo.discountLabel}
                      </span>
                    ) : null}
                    <span className="text-xs font-medium text-neutral-500">
                      {promo.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-neutral-900">
                    {promo.title}
                  </h3>
                  {promo.description ? (
                    <p className="text-xs text-neutral-600">
                      {promo.description}
                    </p>
                  ) : null}
                  <p className="text-xs text-neutral-500">
                    Periode: {formatDate(promo.startsAt)} sampai {formatDate(promo.endsAt)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <form action={togglePromotionAction}>
                    <input type="hidden" name="promoId" value={promo.id} />
                    <input
                      type="hidden"
                      name="nextActive"
                      value={promo.isActive ? "false" : "true"}
                    />
                    <button
                      type="submit"
                      className="inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
                    >
                      {promo.isActive ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                  </form>
                  <form action={deletePromotionAction}>
                    <input type="hidden" name="promoId" value={promo.id} />
                    <button
                      type="submit"
                      className="inline-flex min-h-[40px] items-center rounded-lg border border-red-200 bg-white px-3.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      Hapus
                    </button>
                  </form>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
