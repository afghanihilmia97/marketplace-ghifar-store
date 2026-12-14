"use client";

import Link from "next/link";
import { useState } from "react";
import { WhatsAppButton } from "@/components/ui/whatsapp-button";
import { addToWaCart } from "@/features/wa-cart/storage";
import { formatIdr } from "@/lib/utils";

type ProductPurchasePanelProps = {
  productId: string;
  productTitle: string;
  productSlug: string;
  priceIdr: number;
  unit: string;
  variants: string[];
  isCustomPrice: boolean;
  storeId: string;
  storeName: string;
  storeSlug: string;
  storeWhatsapp: string | null;
};

export function ProductPurchasePanel({
  productId,
  productTitle,
  productSlug,
  priceIdr,
  unit,
  variants,
  isCustomPrice,
  storeId,
  storeName,
  storeSlug,
  storeWhatsapp,
}: ProductPurchasePanelProps) {
  const [selectedVariant, setSelectedVariant] = useState<string | null>(
    variants[0] ?? null,
  );
  const [addedNotice, setAddedNotice] = useState(false);

  const variantText = selectedVariant ? ` (Varian: ${selectedVariant})` : "";
  const priceText = isCustomPrice
    ? `mulai dari ${formatIdr(priceIdr)}`
    : formatIdr(priceIdr);
  const whatsappMessage = `Halo ${storeName}, saya tertarik dengan "${productTitle}"${variantText} (${priceText}) di Ghifar Store. Apakah masih tersedia?`;

  const handleAddToCart = () => {
    addToWaCart({
      productId,
      productTitle,
      productSlug,
      priceIdr,
      unit,
      variant: selectedVariant,
      storeId,
      storeName,
      storeSlug,
      storeWhatsapp,
    });
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 2000);
  };

  return (
    <div className="space-y-4">
      {isCustomPrice ? (
        <p className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-medium text-brand-800">
          Layanan / harga fleksibel: estimasi mulai dari {formatIdr(priceIdr)}. Diskusikan kebutuhan Anda langsung lewat WhatsApp.
        </p>
      ) : null}

      {variants.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-neutral-800">
            Pilih Varian:
          </p>
          <div className="flex flex-wrap gap-2">
            {variants.map((variant) => {
              const active = selectedVariant === variant;
              return (
                <button
                  key={variant}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedVariant(variant)}
                  className={
                    active
                      ? "inline-flex min-h-[38px] items-center rounded-lg border border-brand-600 bg-brand-50 px-3 text-xs font-semibold text-brand-800"
                      : "inline-flex min-h-[38px] items-center rounded-lg border border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
                  }
                >
                  {variant}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <WhatsAppButton
          phone={storeWhatsapp}
          message={whatsappMessage}
          label={
            isCustomPrice
              ? "Minta Penawaran via WhatsApp"
              : "Tanya / Pesan via WhatsApp"
          }
          storeId={storeId}
          productId={productId}
          source="product_detail"
          className="flex-1"
        />
        <button
          type="button"
          onClick={handleAddToCart}
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-brand-600 bg-white px-4 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50"
        >
          {addedNotice ? "Masuk Daftar WA" : "+ Daftar WA"}
        </button>
      </div>

      <div>
        <Link
          href={`/toko/${storeSlug}`}
          className="inline-flex min-h-[40px] w-full items-center justify-center rounded-lg border border-neutral-300 bg-white px-4 text-xs font-semibold text-neutral-800 transition-colors hover:bg-neutral-50"
        >
          Lihat Semua Produk di {storeName}
        </Link>
      </div>
    </div>
  );
}
