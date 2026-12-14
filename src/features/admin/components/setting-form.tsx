"use client";

import { useActionState } from "react";
import { adminSaveSettingAction } from "@/features/admin/actions";
import { INITIAL_ADMIN_ACTION_STATE } from "@/features/admin/types";

export function SettingForm() {
  const [state, formAction, isPending] = useActionState(
    adminSaveSettingAction,
    INITIAL_ADMIN_ACTION_STATE,
  );

  return (
    <form
      action={formAction}
      className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4"
      noValidate
    >
      <h2 className="text-base font-bold text-neutral-900">
        Simpan / Perbarui Pengaturan Platform
      </h2>
      <p className="text-xs text-neutral-600">
        Contoh kunci publik: <code>home_announcement</code> (tampil sebagai banner pengumuman di beranda bila diisi dan ditandai publik).
      </p>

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
            htmlFor="setting-key"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Kunci Pengaturan
          </label>
          <input
            id="setting-key"
            name="key"
            type="text"
            required
            placeholder="home_announcement"
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="setting-desc"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Keterangan <span className="font-normal text-neutral-500">(Opsional)</span>
          </label>
          <input
            id="setting-desc"
            name="description"
            type="text"
            placeholder="Banner pengumuman di beranda"
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="setting-value"
          className="mb-1.5 block text-sm font-semibold text-neutral-800"
        >
          Nilai Pengaturan
        </label>
        <input
          id="setting-value"
          name="valueText"
          type="text"
          placeholder="Contoh: Gratis pendaftaran toko UMKM Cilegon tanpa komisi!"
          className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-neutral-800">
          <input
            type="checkbox"
            name="isPublic"
            defaultChecked
            className="h-4 w-4 rounded border-neutral-300 accent-brand-600"
          />
          <span>Dapat dibaca publik (is_public)</span>
        </label>

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700 disabled:bg-neutral-300 disabled:text-neutral-600"
        >
          {isPending ? "Menyimpan..." : "Simpan Pengaturan"}
        </button>
      </div>
    </form>
  );
}
