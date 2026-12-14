"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import {
  submitReportAction,
  type ReportActionState,
} from "@/features/reports/actions";

const INITIAL_STATE: ReportActionState = {
  status: "idle",
  message: null,
};

type ReportDialogButtonProps = {
  targetType: "store" | "product";
  targetId: string;
  targetName: string;
  isAuthenticated: boolean;
  returnPath: string;
};

export function ReportDialogButton({
  targetType,
  targetId,
  targetName,
  isAuthenticated,
  returnPath,
}: ReportDialogButtonProps) {
  const [open, setOpen] = useState(false);
  const [state, formAction, isPending] = useActionState(
    submitReportAction,
    INITIAL_STATE,
  );

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-[40px] items-center rounded-lg px-3 text-xs font-semibold text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-red-700"
      >
        Laporkan {targetType === "store" ? "Toko" : "Produk"}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/50 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-lg">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="report-dialog-title"
                  className="text-base font-bold text-neutral-900"
                >
                  Laporkan {targetType === "store" ? "Toko" : "Produk"}
                </h2>
                <p className="mt-1 text-xs text-neutral-600">{targetName}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup dialog laporan"
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-neutral-200 text-xs font-semibold text-neutral-700 hover:bg-neutral-100"
              >
                Tutup
              </button>
            </div>

            {!isAuthenticated ? (
              <div className="mt-4 space-y-3">
                <p className="text-sm text-neutral-700">
                  Masuk terlebih dahulu untuk mengirim laporan agar admin dapat menindaklanjuti secara bertanggung jawab.
                </p>
                <Link
                  href={`/masuk?next=${encodeURIComponent(returnPath)}`}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  Masuk ke Akun
                </Link>
              </div>
            ) : (
              <form action={formAction} className="mt-4 space-y-4" noValidate>
                <input type="hidden" name="targetType" value={targetType} />
                <input type="hidden" name="targetId" value={targetId} />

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
                    htmlFor="report-reason"
                    className="mb-1 block text-xs font-semibold text-neutral-800"
                  >
                    Alasan Laporan
                  </label>
                  <select
                    id="report-reason"
                    name="reason"
                    defaultValue="Informasi tidak sesuai / menyesatkan"
                    className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
                  >
                    <option value="Informasi tidak sesuai / menyesatkan">
                      Informasi tidak sesuai / menyesatkan
                    </option>
                    <option value="Indikasi penipuan atau toko palsu">
                      Indikasi penipuan atau toko palsu
                    </option>
                    <option value="Produk dilarang / melanggar aturan">
                      Produk dilarang / melanggar aturan
                    </option>
                    <option value="Nomor WhatsApp tidak aktif / spam">
                      Nomor WhatsApp tidak aktif / spam
                    </option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="report-details"
                    className="mb-1 block text-xs font-semibold text-neutral-800"
                  >
                    Detail Tambahan <span className="font-normal text-neutral-500">(Opsional)</span>
                  </label>
                  <textarea
                    id="report-details"
                    name="details"
                    rows={3}
                    maxLength={500}
                    placeholder="Jelaskan kronologi singkat untuk membantu pemeriksaan admin."
                    className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm text-neutral-900 focus:border-brand-600 focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral-300 bg-white px-4 text-sm font-semibold text-neutral-800 hover:bg-neutral-100"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="inline-flex min-h-[44px] items-center rounded-lg bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700 disabled:bg-neutral-300 disabled:text-neutral-600"
                  >
                    {isPending ? "Mengirim..." : "Kirim Laporan"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
