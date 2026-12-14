"use client";

import { useActionState } from "react";
import { importProductsCsvAction } from "@/features/seller/actions";
import {
  INITIAL_SELLER_ACTION_STATE,
  type CategoryOption,
} from "@/features/seller/types";

type CsvImportPanelProps = {
  categories: CategoryOption[];
};

const SAMPLE_CSV = `title,price_idr,unit,stock_qty,short_description
Beras Pandan Wangi 5kg,78000,karung,20,Beras pulen wangi kemasan 5 kg
Minyak Goreng 2L,36000,pouch,15,Minyak goreng sawit kemasan 2 liter
Telur Ayam Negeri 1kg,29000,kg,30,Telur segar harian dari peternak lokal`;

export function CsvImportPanel({ categories }: CsvImportPanelProps) {
  const [state, formAction, isPending] = useActionState(
    importProductsCsvAction,
    INITIAL_SELLER_ACTION_STATE,
  );

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "template-produk-ghifar-store.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <details className="rounded-2xl border border-neutral-200 bg-white p-5">
      <summary className="flex min-h-[40px] items-center justify-between text-sm font-bold text-neutral-900">
        <span>Import Produk Massal via CSV (Maks. 50 baris)</span>
        <span className="text-xs font-medium text-brand-700">Buka / Tutup</span>
      </summary>

      <form action={formAction} className="mt-4 space-y-4 border-t border-neutral-100 pt-4">
        {state.status === "error" && state.message ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
          >
            {state.message}
          </div>
        ) : null}

        {state.status === "success" && state.message ? (
          <div
            role="status"
            className="rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-xs text-brand-800"
          >
            {state.message}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-[220px] flex-1">
            <label
              htmlFor="csv-category"
              className="mb-1 block text-xs font-semibold text-neutral-800"
            >
              Kategori Default untuk Produk CSV
            </label>
            <select
              id="csv-category"
              name="categoryId"
              required
              defaultValue={categories[0]?.id ?? ""}
              className="min-h-[40px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-xs text-neutral-900"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleDownloadSample}
            className="mt-5 inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
          >
            Unduh Contoh CSV
          </button>
        </div>

        <div>
          <label
            htmlFor="csv-content"
            className="mb-1 block text-xs font-semibold text-neutral-800"
          >
            Tempel Data CSV (kolom: title, price_idr, unit, stock_qty, short_description)
          </label>
          <textarea
            id="csv-content"
            name="csvText"
            rows={5}
            required
            placeholder={SAMPLE_CSV}
            className="w-full rounded-lg border border-neutral-300 bg-canvas px-3 py-2 font-mono text-xs text-neutral-900 focus:border-brand-600 focus:bg-white focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-[40px] items-center rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700 disabled:bg-neutral-300 disabled:text-neutral-600"
        >
          {isPending ? "Mengimpor produk..." : "Import Produk Sekarang"}
        </button>
      </form>
    </details>
  );
}
