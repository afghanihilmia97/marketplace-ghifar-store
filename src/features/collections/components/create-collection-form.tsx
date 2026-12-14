"use client";

import { useActionState } from "react";
import {
  createCollectionAction,
  type CollectionActionState,
} from "@/features/collections/actions";

const INITIAL_STATE: CollectionActionState = {
  status: "idle",
  message: null,
};

export function CreateCollectionForm() {
  const [state, formAction, isPending] = useActionState(
    createCollectionAction,
    INITIAL_STATE,
  );

  return (
    <form
      action={formAction}
      className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4"
      noValidate
    >
      <h2 className="text-base font-bold text-neutral-900">
        Buat Koleksi Tematik Baru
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
            htmlFor="col-title"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Nama Koleksi
          </label>
          <input
            id="col-title"
            name="title"
            type="text"
            required
            placeholder="Contoh: Kuliner Malam Cilegon"
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="col-desc"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Deskripsi Singkat <span className="font-normal text-neutral-500">(Opsional)</span>
          </label>
          <input
            id="col-desc"
            name="description"
            type="text"
            placeholder="Kurasi jajanan dan makanan malam favorit sekitar Cilegon."
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-[44px] items-center rounded-lg bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700 disabled:bg-neutral-300 disabled:text-neutral-600"
        >
          {isPending ? "Menyimpan..." : "Buat Koleksi"}
        </button>
      </div>
    </form>
  );
}
