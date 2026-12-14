"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { WhatsAppButton } from "@/components/ui/whatsapp-button";
import type { AssistantSearchResponse } from "@/features/ai-assistant/types";
import { formatIdr, getAvailabilityLabel } from "@/lib/utils";

const EXAMPLE_PROMPTS = [
  "Cari sembako di bawah 100rb di Cibeber",
  "Produk tersedia yang buka sekarang",
  "Cari beras atau minyak goreng di Cilegon",
];

function formatConfirmedAt(iso: string | null): string {
  if (!iso) return "Belum ada waktu konfirmasi";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Belum ada waktu konfirmasi";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function AssistantClient() {
  const [prompt, setPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<AssistantSearchResponse | null>(null);

  const executeSearch = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (trimmed.length < 2) {
      setErrorMessage("Tulis minimal 2 karakter untuk mulai mencari.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/ai-assistant/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: trimmed }),
      });

      const data = (await response.json()) as AssistantSearchResponse & {
        error?: string;
      };

      if (!response.ok) {
        setErrorMessage(data.error ?? "Gagal memproses pencarian.");
        return;
      }

      setResult(data);
    } catch {
      setErrorMessage(
        "Tidak dapat terhubung ke server pencarian. Silakan coba lagi.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void executeSearch(prompt);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-3" noValidate>
          <label
            htmlFor="assistant-prompt"
            className="block text-sm font-semibold text-neutral-900"
          >
            Ceritakan produk lokal yang sedang Anda cari
          </label>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <input
              id="assistant-prompt"
              type="text"
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              maxLength={240}
              placeholder="Contoh: Cari beras di bawah 80rb di Cibeber yang buka sekarang"
              className="min-h-[44px] flex-1 rounded-lg border border-neutral-300 bg-canvas px-4 text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-brand-600 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg bg-brand-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:bg-neutral-300 disabled:text-neutral-600"
            >
              {isLoading ? "Mencari di Katalog..." : "Cari Produk"}
            </button>
          </div>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-neutral-500">
            Contoh kueri:
          </span>
          {EXAMPLE_PROMPTS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setPrompt(sample);
                void executeSearch(sample);
              }}
              className="inline-flex min-h-[36px] items-center rounded-lg border border-neutral-200 bg-canvas px-3 text-xs font-medium text-neutral-700 transition-colors hover:border-brand-600 hover:text-brand-700"
            >
              {sample}
            </button>
          ))}
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {errorMessage}
          </div>
        ) : null}
      </section>

      {isLoading ? (
        <div
          aria-busy="true"
          className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-6"
        >
          <div className="h-5 w-2/3 animate-pulse rounded bg-neutral-200" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-neutral-100" />
          <div className="grid gap-4 pt-3 sm:grid-cols-2">
            <div className="h-36 animate-pulse rounded-xl bg-neutral-100" />
            <div className="h-36 animate-pulse rounded-xl bg-neutral-100" />
          </div>
        </div>
      ) : null}

      {result && !isLoading ? (
        <section className="space-y-5">
          <div className="rounded-2xl border border-brand-200 bg-brand-50 p-5 space-y-2">
            <p className="text-sm font-semibold text-brand-950">
              {result.summary}
            </p>
            <p className="text-xs text-brand-800">
              {result.disclaimer} Sisa kuota harian: {result.remainingQuota} pencarian.
            </p>
          </div>

          {result.products.length === 0 ? (
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 text-center">
              <p className="text-sm font-semibold text-neutral-900">
                Belum ada produk yang cocok dengan kriteria tersebut.
              </p>
              <p className="mt-1 text-xs text-neutral-600">
                Anda dapat melihat seluruh katalog atau menjelajahi toko sekitar melalui peta Ghifar Near You.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Link
                  href="/katalog"
                  className="inline-flex min-h-[44px] items-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  Buka Katalog Lengkap
                </Link>
                <Link
                  href="/dekat-saya"
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-300 bg-white px-4 text-sm font-semibold text-neutral-800 hover:bg-neutral-100"
                >
                  Buka Ghifar Near You
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {result.products.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-5"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-neutral-500">
                        {item.categoryName}
                      </span>
                      <span className="font-semibold text-brand-700">
                        {item.availabilityStatus
                          ? getAvailabilityLabel(item.availabilityStatus)
                          : "Konfirmasi ke Toko"}
                        {item.stockQty !== null ? ` (${item.stockQty})` : ""}
                      </span>
                    </div>

                    <Link
                      href={`/produk/${item.slug}`}
                      className="block text-base font-bold text-neutral-900 hover:text-brand-700 hover:underline"
                    >
                      {item.title}
                    </Link>

                    <p className="text-lg font-bold text-brand-700">
                      {formatIdr(item.priceIdr)}{" "}
                      <span className="text-xs font-normal text-neutral-500">
                        / {item.unit}
                      </span>
                    </p>

                    <p className="text-xs text-neutral-600">
                      Toko:{" "}
                      <Link
                        href={`/toko/${item.storeSlug}`}
                        className="font-semibold text-neutral-900 hover:underline"
                      >
                        {item.storeName}
                      </Link>
                      {item.districtName
                        ? ` (${item.districtName}${item.cityName ? `, ${item.cityName}` : ""})`
                        : ""}
                      {" | "}
                      {item.storeIsOpenNow ? "Sedang Buka" : "Tutup"}
                    </p>

                    <p className="text-[11px] text-neutral-500">
                      Sumber: Katalog Ghifar Store | Konfirmasi stok:{" "}
                      {formatConfirmedAt(item.lastConfirmedAt)}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-neutral-100 pt-3">
                    <Link
                      href={`/produk/${item.slug}`}
                      className="inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
                    >
                      Detail Produk
                    </Link>
                    {item.storeWhatsapp ? (
                      <WhatsAppButton
                        phone={item.storeWhatsapp}
                        message={`Halo ${item.storeName}, saya menemukan produk "${item.title}" (${formatIdr(item.priceIdr)}) lewat Asisten Belanja Ghifar Store. Apakah masih tersedia?`}
                        label="Hubungi WhatsApp"
                        storeId={item.storeId}
                        productId={item.id}
                        source="ai_assistant"
                        className="min-h-[40px] px-3.5 py-1.5 text-xs"
                      />
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
