"use client";

import { useState } from "react";

type ShareWhatsAppButtonProps = {
  title: string;
  shareText: string;
  path: string;
};

export function ShareWhatsAppButton({
  title,
  shareText,
  path,
}: ShareWhatsAppButtonProps) {
  const [copied, setCopied] = useState(false);

  const getFullUrl = () => {
    if (typeof window === "undefined") return path;
    return `${window.location.origin}${path.startsWith("/") ? path : `/${path}`}`;
  };

  const handleShareWhatsApp = () => {
    const fullUrl = getFullUrl();
    const text = `${shareText}\n${fullUrl}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(getFullUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleShareWhatsApp}
        aria-label={`Bagikan ${title} ke WhatsApp`}
        className="inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-800 transition-colors hover:bg-neutral-100"
      >
        Bagikan ke WhatsApp
      </button>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex min-h-[40px] items-center rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-100"
      >
        {copied ? "Tautan Disalin" : "Salin Tautan"}
      </button>
    </div>
  );
}
