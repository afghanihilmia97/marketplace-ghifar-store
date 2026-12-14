"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { toggleFavoriteAction } from "@/features/favorites/actions";

type FavoriteButtonProps = {
  productId: string;
  initialFavorited: boolean;
  isAuthenticated: boolean;
};

export function FavoriteButton({
  productId,
  initialFavorited,
  isAuthenticated,
}: FavoriteButtonProps) {
  const [isFavorited, setIsFavorited] = useState(initialFavorited);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!isAuthenticated) {
    return (
      <Link
        href="/masuk"
        className="inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-800 transition-colors hover:bg-neutral-100"
      >
        Simpan Favorit
      </Link>
    );
  }

  const handleToggle = () => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await toggleFavoriteAction({ productId });
      if (!res.ok) {
        setErrorMsg(res.error ?? "Gagal memproses favorit.");
        return;
      }
      setIsFavorited(res.isFavorited);
    });
  };

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={isPending}
        onClick={handleToggle}
        aria-pressed={isFavorited}
        className={
          isFavorited
            ? "inline-flex min-h-[40px] items-center rounded-lg border border-brand-200 bg-brand-50 px-3.5 text-xs font-semibold text-brand-800 transition-colors hover:bg-brand-100"
            : "inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-800 transition-colors hover:bg-neutral-100"
        }
      >
        {isPending
          ? "Menyimpan..."
          : isFavorited
            ? "Tersimpan di Favorit"
            : "Simpan Favorit"}
      </button>
      {errorMsg ? (
        <span className="text-xs text-red-700">{errorMsg}</span>
      ) : null}
    </div>
  );
}
