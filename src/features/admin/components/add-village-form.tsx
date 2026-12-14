"use client";

import { useActionState } from "react";
import { adminCreateVillageAction } from "@/features/admin/actions";
import {
  INITIAL_ADMIN_ACTION_STATE,
  type AdminDistrictItem,
} from "@/features/admin/types";

type AddVillageFormProps = {
  districts: AdminDistrictItem[];
};

export function AddVillageForm({ districts }: AddVillageFormProps) {
  const [state, formAction, isPending] = useActionState(
    adminCreateVillageAction,
    INITIAL_ADMIN_ACTION_STATE,
  );

  return (
    <form
      action={formAction}
      className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4"
      noValidate
    >
      <h2 className="text-base font-bold text-neutral-900">
        Tambah Kelurahan Baru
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
            htmlFor="vil-district"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Kecamatan
          </label>
          <select
            id="vil-district"
            name="districtId"
            required
            defaultValue={districts[0]?.id ?? ""}
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          >
            <option value="">Pilih Kecamatan</option>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}, {d.cityName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="vil-name"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Nama Kelurahan / Desa
          </label>
          <input
            id="vil-name"
            name="name"
            type="text"
            required
            placeholder="Contoh: Waluya"
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="vil-postal"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Kode Pos <span className="font-normal text-neutral-500">(Opsional)</span>
          </label>
          <input
            id="vil-postal"
            name="postalCode"
            type="text"
            placeholder="17533"
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-neutral-900 px-5 text-sm font-semibold text-white hover:bg-neutral-800 disabled:bg-neutral-300 disabled:text-neutral-600"
        >
          {isPending ? "Menyimpan..." : "Tambah Kelurahan"}
        </button>
      </div>
    </form>
  );
}
