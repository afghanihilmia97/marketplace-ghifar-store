"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ImageUploadField } from "@/components/ui/image-upload-field";
import { saveProductAction } from "@/features/seller/actions";
import {
  INITIAL_SELLER_ACTION_STATE,
  type CategoryOption,
  type SellerProductDetail,
} from "@/features/seller/types";

type ProductFormProps = {
  categories: CategoryOption[];
  product?: SellerProductDetail | null;
};

export function ProductForm({ categories, product }: ProductFormProps) {
  const [state, formAction, isPending] = useActionState(
    saveProductAction,
    INITIAL_SELLER_ACTION_STATE,
  );

  const [imageUrlsText, setImageUrlsText] = useState(
    product?.images.map((img) => img.url).join("\n") ?? "",
  );

  const previewUrls = imageUrlsText
    .split(/\r?\n/)
    .map((u) => u.trim())
    .filter((u) => /^https?:\/\//i.test(u))
    .slice(0, 5);

  return (
    <form action={formAction} className="space-y-6" noValidate>
      {product ? (
        <input type="hidden" name="productId" value={product.id} />
      ) : null}

      {state.status === "error" && state.message ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {state.message}
        </div>
      ) : null}

      <div className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-neutral-900">
          Informasi Produk
        </h2>

        <div>
          <label
            htmlFor="product-title"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Nama Produk
          </label>
          <input
            id="product-title"
            name="title"
            type="text"
            required
            defaultValue={product?.title ?? ""}
            placeholder="Contoh: Beras Pandan Wangi 5 Kg"
            aria-invalid={Boolean(state.fieldErrors?.title)}
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
          {state.fieldErrors?.title ? (
            <p className="mt-1 text-xs font-medium text-red-700">
              {state.fieldErrors.title}
            </p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="product-category"
              className="mb-1.5 block text-sm font-semibold text-neutral-800"
            >
              Kategori
            </label>
            <select
              id="product-category"
              name="categoryId"
              required
              defaultValue={product?.categoryId ?? categories[0]?.id ?? ""}
              className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
            >
              <option value="">Pilih Kategori</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.parentId ? `  ${cat.name}` : cat.name}
                </option>
              ))}
            </select>
            {state.fieldErrors?.categoryId ? (
              <p className="mt-1 text-xs font-medium text-red-700">
                {state.fieldErrors.categoryId}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="product-status"
              className="mb-1.5 block text-sm font-semibold text-neutral-800"
            >
              Status Tayang
            </label>
            <select
              id="product-status"
              name="status"
              defaultValue={
                product?.status === "rejected"
                  ? "draft"
                  : product?.status ?? "published"
              }
              className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
            >
              <option value="published">Tayang di Katalog</option>
              <option value="draft">Simpan sebagai Draf</option>
              <option value="archived">Arsipkan</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="product-price"
              className="mb-1.5 block text-sm font-semibold text-neutral-800"
            >
              Harga Jual (Rp)
            </label>
            <input
              id="product-price"
              name="priceIdr"
              type="number"
              min={100}
              step={100}
              required
              defaultValue={product?.priceIdr ?? ""}
              placeholder="75000"
              aria-invalid={Boolean(state.fieldErrors?.priceIdr)}
              className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
            />
            {state.fieldErrors?.priceIdr ? (
              <p className="mt-1 text-xs font-medium text-red-700">
                {state.fieldErrors.priceIdr}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="product-compare-price"
              className="mb-1.5 block text-sm font-semibold text-neutral-800"
            >
              Harga Coret <span className="font-normal text-neutral-500">(Opsional)</span>
            </label>
            <input
              id="product-compare-price"
              name="compareAtPriceIdr"
              type="number"
              min={100}
              step={100}
              defaultValue={product?.compareAtPriceIdr ?? ""}
              placeholder="82000"
              aria-invalid={Boolean(state.fieldErrors?.compareAtPriceIdr)}
              className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
            />
            {state.fieldErrors?.compareAtPriceIdr ? (
              <p className="mt-1 text-xs font-medium text-red-700">
                {state.fieldErrors.compareAtPriceIdr}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="product-unit"
              className="mb-1.5 block text-sm font-semibold text-neutral-800"
            >
              Satuan
            </label>
            <input
              id="product-unit"
              name="unit"
              type="text"
              required
              defaultValue={product?.unit ?? "pcs"}
              placeholder="pcs, kg, porsi, dus"
              className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="product-variants"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Pilihan Varian <span className="font-normal text-neutral-500">(Opsional, pisahkan dengan koma)</span>
          </label>
          <input
            id="product-variants"
            name="variants"
            type="text"
            defaultValue={product?.variants.join(", ") ?? ""}
            placeholder="Contoh: 1 kg, 5 kg, 10 kg atau Pedas, Sedang, Original"
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>

        <label className="inline-flex min-h-[44px] items-center gap-2.5 text-sm font-medium text-neutral-800">
          <input
            type="checkbox"
            name="isCustomPrice"
            defaultChecked={product?.isCustomPrice ?? false}
            className="h-4 w-4 rounded border-neutral-300 accent-brand-600"
          />
          <span>Mode Jasa Custom (tampilkan sebagai &ldquo;Mulai dari / Minta Penawaran WA&rdquo;)</span>
        </label>

        <div>
          <label
            htmlFor="product-short-desc"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Ringkasan Singkat
          </label>
          <input
            id="product-short-desc"
            name="shortDescription"
            type="text"
            maxLength={220}
            defaultValue={product?.shortDescription ?? ""}
            placeholder="Satu kalimat singkat tentang keunggulan produk ini."
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="product-description"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Deskripsi Lengkap
          </label>
          <textarea
            id="product-description"
            name="description"
            rows={5}
            defaultValue={product?.description ?? ""}
            placeholder="Spesifikasi, berat bersih, pilihan varian, atau info pengiriman lokal."
            className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-neutral-900">
          Ketersediaan & Stok
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="product-stock-qty"
              className="mb-1.5 block text-sm font-semibold text-neutral-800"
            >
              Jumlah Stok
            </label>
            <input
              id="product-stock-qty"
              name="stockQty"
              type="number"
              min={0}
              required
              defaultValue={product?.stockQty ?? 10}
              className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="product-availability"
              className="mb-1.5 block text-sm font-semibold text-neutral-800"
            >
              Status Ketersediaan
            </label>
            <select
              id="product-availability"
              name="availabilityStatus"
              defaultValue={product?.availabilityStatus ?? "in_stock"}
              className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
            >
              <option value="in_stock">Tersedia</option>
              <option value="low_stock">Stok Terbatas</option>
              <option value="out_of_stock">Stok Habis</option>
              <option value="preorder">Pre-Order</option>
            </select>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-neutral-900">
          Foto Produk <span className="font-normal text-neutral-500">(Maksimal 5 Foto)</span>
        </h2>

        <ImageUploadField
          id="product-photo-upload"
          label="Unggah Foto Produk dari Perangkat"
          folder="products"
          multiple
          onUploaded={(url) =>
            setImageUrlsText((prev) =>
              prev.trim() ? `${prev.trim()}\n${url}` : url,
            )
          }
        />

        <div>
          <label
            htmlFor="product-images"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Daftar URL Foto (otomatis terisi saat unggah, atau tempel manual)
          </label>
          <textarea
            id="product-images"
            name="imageUrls"
            rows={3}
            value={imageUrlsText}
            onChange={(event) => setImageUrlsText(event.target.value)}
            placeholder="https://contoh.com/foto-produk-1.jpg"
            className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
          {state.fieldErrors?.imageUrls ? (
            <p className="mt-1 text-xs font-medium text-red-700">
              {state.fieldErrors.imageUrls}
            </p>
          ) : null}
        </div>

        {previewUrls.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {previewUrls.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={`Pratinjau foto produk ${idx + 1}`}
                  width={160}
                  height={160}
                  className="aspect-square w-full object-cover"
                />
                <p className="px-2 py-1 text-center text-[11px] font-medium text-neutral-600">
                  {idx === 0 ? "Foto Utama" : `Foto ${idx + 1}`}
                </p>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-neutral-900">
          SEO Produk <span className="font-normal text-neutral-500">(Opsional)</span>
        </h2>

        <div>
          <label
            htmlFor="product-seo-title"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Judul SEO
          </label>
          <input
            id="product-seo-title"
            name="seoTitle"
            type="text"
            maxLength={70}
            defaultValue={product?.seoTitle ?? ""}
            placeholder="Biarkan kosong untuk menggunakan nama produk otomatis"
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="product-seo-description"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Deskripsi SEO
          </label>
          <textarea
            id="product-seo-description"
            name="seoDescription"
            rows={2}
            maxLength={160}
            defaultValue={product?.seoDescription ?? ""}
            placeholder="Ringkasan singkat produk untuk mesin pencari (maksimal 160 karakter)."
            className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link
          href="/seller/produk"
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-neutral-300 bg-white px-5 text-sm font-semibold text-neutral-800 transition-colors hover:bg-neutral-100"
        >
          Batal
        </Link>
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:bg-neutral-300 disabled:text-neutral-600"
        >
          {isPending
            ? "Menyimpan produk..."
            : product
              ? "Simpan Perubahan Produk"
              : "Tambahkan Produk"}
        </button>
      </div>
    </form>
  );
}
