"use client";

import { useActionState } from "react";
import { submitVerificationAction } from "@/features/seller/actions";
import {
  INITIAL_SELLER_ACTION_STATE,
  type SellerStoreDetail,
} from "@/features/seller/types";

type VerificationFormProps = {
  store: SellerStoreDetail;
};

export function VerificationForm({ store }: VerificationFormProps) {
  const [state, formAction, isPending] = useActionState(
    submitVerificationAction,
    INITIAL_SELLER_ACTION_STATE,
  );

  const latest = store.latestVerification;

  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-neutral-900">
            Verifikasi Toko Lokal
          </h2>
          <p className="mt-1 text-sm text-neutral-600">
            Ajukan verifikasi agar toko Anda mendapatkan lencana terverifikasi dan tampil di katalog publik.
          </p>
        </div>

        {store.isVerified ? (
          <span className="rounded-md border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
            Terverifikasi
          </span>
        ) : latest?.status === "pending" ? (
          <span className="rounded-md border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
            Menunggu Peninjauan
          </span>
        ) : latest?.status === "rejected" ? (
          <span className="rounded-md border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-800">
            Perlu Perbaikan
          </span>
        ) : (
          <span className="rounded-md border border-neutral-200 bg-neutral-100 px-3 py-1 text-xs font-semibold text-neutral-700">
            Belum Diajukan
          </span>
        )}
      </div>

      {latest?.status === "rejected" && latest.reviewNotes ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <p className="font-semibold">Catatan Admin:</p>
          <p className="mt-1">{latest.reviewNotes}</p>
        </div>
      ) : null}

      {store.isVerified ? (
        <p className="text-sm text-brand-800">
          Toko Anda sudah terverifikasi oleh tim Ghifar Store.
        </p>
      ) : latest?.status === "pending" ? (
        <p className="text-sm text-neutral-600">
          Pengajuan verifikasi Anda sedang ditinjau oleh admin. Anda akan melihat pembaruan status di halaman ini.
        </p>
      ) : (
        <form action={formAction} className="space-y-4" noValidate>
          {state.status === "error" && state.message ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {state.message}
            </div>
          ) : null}

          {state.status === "success" && state.message ? (
            <div
              role="status"
              className="rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800"
            >
              {state.message}
            </div>
          ) : null}

          <div>
            <label
              htmlFor="verify-doc-url"
              className="mb-1.5 block text-sm font-semibold text-neutral-800"
            >
              Tautan Foto Toko / Dokumen Usaha{" "}
              <span className="font-normal text-neutral-500">(Opsional)</span>
            </label>
            <input
              id="verify-doc-url"
              name="businessDocUrl"
              type="url"
              placeholder="https://..."
              className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
            />
            {state.fieldErrors?.businessDocUrl ? (
              <p className="mt-1 text-xs font-medium text-red-700">
                {state.fieldErrors.businessDocUrl}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="verify-notes"
              className="mb-1.5 block text-sm font-semibold text-neutral-800"
            >
              Keterangan Usaha
            </label>
            <textarea
              id="verify-notes"
              name="notes"
              rows={3}
              required
              placeholder="Tuliskan jenis usaha, alamat fisik, dan patokan lokasi untuk mempermudah verifikasi admin."
              className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
            />
            {state.fieldErrors?.notes ? (
              <p className="mt-1 text-xs font-medium text-red-700">
                {state.fieldErrors.notes}
              </p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-neutral-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-neutral-800 disabled:bg-neutral-300 disabled:text-neutral-600"
          >
            {isPending ? "Mengirim pengajuan..." : "Ajukan Verifikasi Toko"}
          </button>
        </form>
      )}
    </section>
  );
}
