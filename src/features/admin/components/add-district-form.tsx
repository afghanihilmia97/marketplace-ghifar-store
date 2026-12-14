"use client";

import { useActionState } from "react";
import { adminCreateDistrictAction } from "@/features/admin/actions";
import { INITIAL_ADMIN_ACTION_STATE } from "@/features/admin/types";

export function AddDistrictForm() {
  const [state, formAction, isPending] = useActionState(
    adminCreateDistrictAction,
    INITIAL_ADMIN_ACTION_STATE,
  );

  return (
    <form
      action={formAction}
      className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4"
      noValidate
    >
      <h2 className="text-base font-bold text-neutral-900">
        Tambah Kecamatan / Wilayah Baru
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

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="dist-province"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Provinsi
          </label>
          <input
            id="dist-province"
            name="provinceName"
            type="text"
            required
            defaultValue="Banten"
            placeholder="Banten / Jawa Barat"
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="dist-city"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Kota / Kabupaten
          </label>
          <input
            id="dist-city"
            name="cityName"
            type="text"
            required
            placeholder="Contoh: Kota Cilegon / Kab. Bekasi"
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="dist-name"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Nama Kecamatan
          </label>
          <input
            id="dist-name"
            name="name"
            type="text"
            required
            placeholder="Contoh: Cikarang Utara"
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-neutral-800">
          <input
            type="checkbox"
            name="isPilot"
            className="h-4 w-4 rounded border-neutral-300 accent-brand-600"
          />
          <span>Tandai sebagai Kecamatan Pilot</span>
        </label>

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700 disabled:bg-neutral-300 disabled:text-neutral-600"
        >
          {isPending ? "Menyimpan..." : "Tambah Wilayah"}
        </button>
      </div>
    </form>
  );
}
