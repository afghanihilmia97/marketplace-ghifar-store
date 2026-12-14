"use client";

import { useState, type ChangeEvent } from "react";

type ImageUploadFieldProps = {
  id: string;
  label: string;
  folder: "products" | "logos" | "banners";
  multiple?: boolean;
  onUploaded: (url: string) => void;
};

export function ImageUploadField({
  id,
  label,
  folder,
  multiple = false,
  onUploaded,
}: ImageUploadFieldProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setErrorText(null);
    setStatusText("Mengunggah foto ke Supabase Storage...");

    try {
      const list = Array.from(files).slice(0, multiple ? 5 : 1);
      let uploadedCount = 0;

      for (const file of list) {
        const body = new FormData();
        body.append("file", file);
        body.append("folder", folder);

        const res = await fetch("/api/upload", {
          method: "POST",
          body,
        });
        const data = (await res.json()) as { url?: string; error?: string };

        if (!res.ok || !data.url) {
          setErrorText(data.error ?? "Gagal mengunggah foto.");
          break;
        }

        onUploaded(data.url);
        uploadedCount += 1;
      }

      if (uploadedCount > 0) {
        setStatusText(`${uploadedCount} foto berhasil diunggah.`);
      }
    } catch {
      setErrorText("Terjadi kendala jaringan saat mengunggah foto.");
    } finally {
      setIsUploading(false);
      event.target.value = "";
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-3">
        <label
          htmlFor={id}
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-brand-200 bg-brand-50 px-4 text-xs font-semibold text-brand-800 transition-colors hover:bg-brand-100"
        >
          {isUploading ? "Mengunggah..." : label}
        </label>
        <input
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple={multiple}
          disabled={isUploading}
          onChange={handleFileChange}
          className="sr-only"
        />
        <span className="text-xs text-neutral-500">
          JPG, PNG, atau WebP (maks. 3 MB)
        </span>
      </div>

      {statusText && !errorText ? (
        <p className="text-xs font-medium text-brand-700">{statusText}</p>
      ) : null}
      {errorText ? (
        <p role="alert" className="text-xs font-medium text-red-700">
          {errorText}
        </p>
      ) : null}
    </div>
  );
}
