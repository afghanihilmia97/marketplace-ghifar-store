"use client";

import { useActionState } from "react";
import { adminCreateCategoryAction } from "@/features/admin/actions";
import {
  INITIAL_ADMIN_ACTION_STATE,
  type AdminCategoryItem,
} from "@/features/admin/types";

type AddCategoryFormProps = {
  parentOptions: AdminCategoryItem[];
};

export function AddCategoryForm({ parentOptions }: AddCategoryFormProps) {
  const [state, formAction, isPending] = useActionState(
    adminCreateCategoryAction,
    INITIAL_ADMIN_ACTION_STATE,
  );

  return (
    <form
      action={formAction}
      className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4"
      noValidate
    >
      <h2 className="text-base font-bold text-neutral-900">
        Tambah Kategori Baru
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
            htmlFor="cat-name"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Nama Kategori
          </label>
          <input
            id="cat-name"
            name="name"
            type="text"
            required
            placeholder="Contoh: Otomotif & Bengkel"
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="cat-parent"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Induk Kategori <span className="font-normal text-neutral-500">(Opsional)</span>
          </label>
          <select
            id="cat-parent"
            name="parentId"
            defaultValue=""
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          >
            <option value="">Kategori Utama (Tanpa Induk)</option>
            {parentOptions.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="cat-order"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Urutan Tampil
          </label>
          <input
            id="cat-order"
            name="sortOrder"
            type="number"
            min={0}
            max={999}
            defaultValue={50}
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
          {isPending ? "Menyimpan..." : "Tambah Kategori"}
        </button>
      </div>
    </form>
  );
}
