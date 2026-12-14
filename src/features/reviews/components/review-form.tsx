"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  submitReviewAction,
  type ReviewActionState,
} from "@/features/reviews/actions";

const INITIAL_STATE: ReviewActionState = {
  status: "idle",
  message: null,
};

type ReviewFormProps = {
  productId: string;
  storeId: string;
  productSlug: string;
  isAuthenticated: boolean;
};

export function ReviewForm({
  productId,
  storeId,
  productSlug,
  isAuthenticated,
}: ReviewFormProps) {
  const [state, formAction, isPending] = useActionState(
    submitReviewAction,
    INITIAL_STATE,
  );

  if (!isAuthenticated) {
    return (
      <div className="rounded-xl border border-neutral-200 bg-white p-5">
        <p className="text-sm text-neutral-700">
          Sudah pernah belanja produk ini? Masuk untuk menulis ulasan bagi pembeli sekitar.
        </p>
        <Link
          href={`/masuk?next=${encodeURIComponent(`/produk/${productSlug}`)}`}
          className="mt-3 inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-4 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
        >
          Masuk untuk Menulis Ulasan
        </Link>
      </div>
    );
  }

  return (
    <form
      action={formAction}
      className="rounded-xl border border-neutral-200 bg-white p-5 space-y-4"
      noValidate
    >
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="storeId" value={storeId} />
      <input type="hidden" name="productSlug" value={productSlug} />

      <h3 className="text-sm font-bold text-neutral-900">Tulis Ulasan Anda</h3>

      {state.status === "error" && state.message ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
        >
          {state.message}
        </div>
      ) : null}

      {state.status === "success" && state.message ? (
        <div
          role="status"
          className="rounded-lg border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-xs text-brand-800"
        >
          {state.message}
        </div>
      ) : null}

      <div>
        <label
          htmlFor="review-rating"
          className="mb-1 block text-xs font-semibold text-neutral-800"
        >
          Penilaian
        </label>
        <select
          id="review-rating"
          name="rating"
          defaultValue="5"
          className="min-h-[44px] w-full max-w-xs rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
        >
          <option value="5">5 / 5 (Sangat Puas)</option>
          <option value="4">4 / 5 (Puas)</option>
          <option value="3">3 / 5 (Cukup)</option>
          <option value="2">2 / 5 (Kurang)</option>
          <option value="1">1 / 5 (Sangat Kurang)</option>
        </select>
      </div>

      <div>
        <label
          htmlFor="review-comment"
          className="mb-1 block text-xs font-semibold text-neutral-800"
        >
          Ulasan Singkat
        </label>
        <textarea
          id="review-comment"
          name="comment"
          rows={3}
          required
          maxLength={500}
          placeholder="Bagikan pengalaman kualitas produk dan respon penjual."
          className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700 disabled:bg-neutral-300 disabled:text-neutral-600"
      >
        {isPending ? "Mengirim ulasan..." : "Kirim Ulasan"}
      </button>
    </form>
  );
}
