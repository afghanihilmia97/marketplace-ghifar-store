"use client";

import { useActionState } from "react";
import {
  createPromotionAction,
  type PromotionActionState,
} from "@/features/promotions/actions";

const INITIAL_STATE: PromotionActionState = {
  status: "idle",
  message: null,
};

export function PromotionForm() {
  const [state, formAction, isPending] = useActionState(
    createPromotionAction,
    INITIAL_STATE,
  );

  const today = new Date().toISOString().slice(0, 10);
  const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  return (
    <form
      action={formAction}
      className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4"
      noValidate
    >
      <h2 className="text-base font-bold text-neutral-900">
        Buat Promo Lokal Baru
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

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="promo-title"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Judul Promo
          </label>
          <input
            id="promo-title"
            name="title"
            type="text"
            required
            placeholder="Contoh: Gratis Antar Area Cibeber"
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="promo-label"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Label Singkat
          </label>
          <input
            id="promo-label"
            name="discountLabel"
            type="text"
            required
            placeholder="Contoh: Diskon 10% / Gratis Ongkir"
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="promo-desc"
          className="mb-1.5 block text-sm font-semibold text-neutral-800"
        >
          Syarat & Keterangan <span className="font-normal text-neutral-500">(Opsional)</span>
        </label>
        <textarea
          id="promo-desc"
          name="description"
          rows={2}
          placeholder="Contoh: Minimal belanja Rp 50.000 khusus pengantaran radius 3 km."
          className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="promo-start"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Berlaku Mulai
          </label>
          <input
            id="promo-start"
            name="startsAt"
            type="date"
            required
            defaultValue={today}
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="promo-end"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Berlaku Sampai
          </label>
          <input
            id="promo-end"
            name="endsAt"
            type="date"
            required
            defaultValue={nextWeek}
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700 disabled:bg-neutral-300 disabled:text-neutral-600"
        >
          {isPending ? "Menyimpan..." : "Simpan & Aktifkan Promo"}
        </button>
      </div>
    </form>
  );
}
