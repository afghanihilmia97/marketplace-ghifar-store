import Link from "next/link";
import {
  adminReviewVerificationAction,
  adminUpdateStoreAction,
} from "@/features/admin/actions";
import { getAdminStoresAndVerifications } from "@/features/admin/queries";
import { requireAdminUser } from "@/features/auth/queries";
import type { StoreStatus } from "@/types/database";

function getStoreStatusBadge(status: StoreStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case "active":
      return {
        label: "Aktif",
        className: "border-brand-200 bg-brand-50 text-brand-700",
      };
    case "pending":
      return {
        label: "Menunggu Aktivasi",
        className: "border-amber-200 bg-amber-50 text-amber-800",
      };
    case "suspended":
      return {
        label: "Ditangguhkan",
        className: "border-red-200 bg-red-50 text-red-700",
      };
  }
}

type AdminStoresPageProps = {
  searchParams: Promise<{ saved?: string; error?: string }>;
};

export default async function AdminStoresPage({
  searchParams,
}: AdminStoresPageProps) {
  const params = await searchParams;
  await requireAdminUser("/admin/toko");
  const { stores, verifications } = await getAdminStoresAndVerifications();

  const pendingVerifications = verifications.filter(
    (v) => v.status === "pending",
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Toko & Verifikasi Seller
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Aktifkan toko baru, setujui pengajuan verifikasi seller, atau tangguhkan toko yang melanggar ketentuan.
          </p>
        </div>
        <a
          href="/api/export/csv?type=admin_stores"
          className="inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-4 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
        >
          Export CSV Toko
        </a>
      </div>

      {params.saved ? (
        <div
          role="status"
          className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800"
        >
          {params.saved}
        </div>
      ) : null}

      {params.error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {params.error}
        </div>
      ) : null}

      <section aria-labelledby="pending-verifications-heading" className="space-y-3">
        <h2
          id="pending-verifications-heading"
          className="text-base font-bold text-neutral-900"
        >
          Pengajuan Verifikasi Menunggu ({pendingVerifications.length})
        </h2>

        {pendingVerifications.length === 0 ? (
          <div className="rounded-xl border border-neutral-200 bg-white p-5 text-sm text-neutral-600">
            Tidak ada pengajuan verifikasi seller yang menunggu peninjauan saat ini.
          </div>
        ) : (
          <div className="space-y-3">
            {pendingVerifications.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-amber-200 bg-white p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-neutral-900">
                      {item.storeName}
                    </h3>
                    <p className="text-xs text-neutral-500">
                      Pemohon: {item.applicantEmail}
                    </p>
                  </div>
                  <span className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                    Menunggu Tinjauan
                  </span>
                </div>

                {item.notes ? (
                  <p className="text-sm text-neutral-700">{item.notes}</p>
                ) : null}

                {item.businessDocUrl ? (
                  <p className="text-xs">
                    Dokumen:{" "}
                    <a
                      href={item.businessDocUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-brand-700 underline"
                    >
                      Buka tautan dokumen
                    </a>
                  </p>
                ) : null}

                <div className="flex flex-wrap gap-2 pt-2">
                  <form action={adminReviewVerificationAction}>
                    <input type="hidden" name="verificationId" value={item.id} />
                    <input type="hidden" name="storeId" value={item.storeId} />
                    <input type="hidden" name="decision" value="approved" />
                    <button
                      type="submit"
                      className="inline-flex min-h-[40px] items-center rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700"
                    >
                      Setujui & Aktifkan Toko
                    </button>
                  </form>

                  <form
                    action={adminReviewVerificationAction}
                    className="flex flex-wrap items-center gap-2"
                  >
                    <input type="hidden" name="verificationId" value={item.id} />
                    <input type="hidden" name="storeId" value={item.storeId} />
                    <input type="hidden" name="decision" value="rejected" />
                    <label className="sr-only" htmlFor={`reject-note-${item.id}`}>
                      Alasan penolakan
                    </label>
                    <input
                      id={`reject-note-${item.id}`}
                      name="reviewNotes"
                      type="text"
                      placeholder="Catatan penolakan (opsional)"
                      className="min-h-[40px] rounded-lg border border-neutral-300 bg-white px-3 text-xs text-neutral-900"
                    />
                    <button
                      type="submit"
                      className="inline-flex min-h-[40px] items-center rounded-lg border border-red-200 bg-white px-4 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      Tolak
                    </button>
                  </form>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="all-stores-heading" className="space-y-3">
        <h2
          id="all-stores-heading"
          className="text-base font-bold text-neutral-900"
        >
          Daftar Semua Toko ({stores.length})
        </h2>

        {stores.length === 0 ? (
          <div className="rounded-xl border border-neutral-200 bg-white p-6 text-sm text-neutral-600">
            Belum ada toko terdaftar di Ghifar Store.
          </div>
        ) : (
          <div className="space-y-3">
            {stores.map((store) => {
              const badge = getStoreStatusBadge(store.status);
              return (
                <article
                  key={store.id}
                  className="rounded-xl border border-neutral-200 bg-white p-5"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-neutral-900">
                          {store.name}
                        </h3>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                        {store.isVerified ? (
                          <span className="rounded-md border border-brand-200 bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
                            Terverifikasi
                          </span>
                        ) : null}
                      </div>

                      <p className="text-xs text-neutral-600">
                        Pemilik: {store.ownerName ?? "Tanpa Nama"} ({store.ownerEmail}) |{" "}
                        {store.districtLabel ?? "Wilayah belum diisi"} |{" "}
                        {store.productCount} produk
                      </p>
                      {store.whatsappNumber ? (
                        <p className="text-xs text-neutral-500">
                          WhatsApp: +{store.whatsappNumber}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {store.status !== "active" ? (
                        <form action={adminUpdateStoreAction}>
                          <input type="hidden" name="storeId" value={store.id} />
                          <input type="hidden" name="status" value="active" />
                          <input type="hidden" name="isVerified" value="true" />
                          <button
                            type="submit"
                            className="inline-flex min-h-[40px] items-center rounded-lg bg-brand-600 px-3.5 text-xs font-semibold text-white hover:bg-brand-700"
                          >
                            Aktifkan & Verifikasi
                          </button>
                        </form>
                      ) : (
                        <form action={adminUpdateStoreAction}>
                          <input type="hidden" name="storeId" value={store.id} />
                          <input type="hidden" name="status" value="suspended" />
                          <button
                            type="submit"
                            className="inline-flex min-h-[40px] items-center rounded-lg border border-red-200 bg-white px-3.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            Tangguhkan
                          </button>
                        </form>
                      )}

                      <form action={adminUpdateStoreAction}>
                        <input type="hidden" name="storeId" value={store.id} />
                        <input
                          type="hidden"
                          name="isVerified"
                          value={store.isVerified ? "false" : "true"}
                        />
                        <button
                          type="submit"
                          className="inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
                        >
                          {store.isVerified
                            ? "Cabut Verifikasi"
                            : "Tandai Terverifikasi"}
                        </button>
                      </form>

                      <form action={adminUpdateStoreAction}>
                        <input type="hidden" name="storeId" value={store.id} />
                        <input
                          type="hidden"
                          name="isFeatured"
                          value={store.isFeatured ? "false" : "true"}
                        />
                        <button
                          type="submit"
                          className="inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
                        >
                          {store.isFeatured
                            ? "Hapus Unggulan"
                            : "Jadikan Unggulan"}
                        </button>
                      </form>

                      {store.status === "active" ? (
                        <Link
                          href={`/toko/${store.slug}`}
                          className="inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-100"
                        >
                          Lihat Toko
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
