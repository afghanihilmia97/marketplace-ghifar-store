"use client";

import { useActionState } from "react";
import {
  createBuyerRequestAction,
  type BuyerRequestActionState,
} from "@/features/requests/actions";

const INITIAL_STATE: BuyerRequestActionState = {
  status: "idle",
  message: null,
};

type BuyerRequestFormProps = {
  districts: Array<{ id: string; name: string; cityName: string }>;
  categories: Array<{ id: string; name: string }>;
};

export function BuyerRequestForm({
  districts,
  categories,
}: BuyerRequestFormProps) {
  const [state, formAction, isPending] = useActionState(
    createBuyerRequestAction,
    INITIAL_STATE,
  );

  return (
    <form
      action={formAction}
      className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4"
      noValidate
    >
      <h2 className="text-base font-bold text-neutral-900">
        Tulis Permintaan Barang / Jasa Lokal
      </h2>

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
          htmlFor="req-title"
          className="mb-1.5 block text-sm font-semibold text-neutral-800"
        >
          Barang atau Jasa yang Dicari
        </label>
        <input
          id="req-title"
          name="title"
          type="text"
          required
          placeholder="Contoh: Butuh 50 nasi kotak untuk Sabtu siang di Cibeber"
          className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="req-name"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Nama Anda
          </label>
          <input
            id="req-name"
            name="requesterName"
            type="text"
            required
            placeholder="Nama panggilan atau lengkap"
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="req-wa"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Nomor WhatsApp (untuk dihubungi penjual)
          </label>
          <input
            id="req-wa"
            name="whatsappNumber"
            type="tel"
            required
            placeholder="081234567890"
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="req-district"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Kecamatan
          </label>
          <select
            id="req-district"
            name="districtId"
            defaultValue=""
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          >
            <option value="">Semua Kecamatan</option>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}, {d.cityName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="req-category"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Kategori
          </label>
          <select
            id="req-category"
            name="categoryId"
            defaultValue=""
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          >
            <option value="">Umum / Lainnya</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="req-budget"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Estimasi Budget (Rp) <span className="font-normal text-neutral-500">(Opsional)</span>
          </label>
          <input
            id="req-budget"
            name="budgetIdr"
            type="number"
            min={0}
            placeholder="100000"
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="req-details"
          className="mb-1.5 block text-sm font-semibold text-neutral-800"
        >
          Detail Tambahan <span className="font-normal text-neutral-500">(Opsional)</span>
        </label>
        <textarea
          id="req-details"
          name="details"
          rows={2}
          placeholder="Spesifikasi, jumlah, atau jadwal pengantaran yang diinginkan."
          className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
        />
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand-600 px-6 text-sm font-semibold text-white hover:bg-brand-700 disabled:bg-neutral-300 disabled:text-neutral-600"
        >
          {isPending ? "Mengirim..." : "Terbitkan Permintaan"}
        </button>
      </div>
    </form>
  );
}
