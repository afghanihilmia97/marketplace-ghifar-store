"use client";

import { trackClickEvent } from "@/features/analytics/client";
import { buildWhatsAppUrl, cn } from "@/lib/utils";

interface WhatsAppButtonProps {
  phone: string | null | undefined;
  message: string;
  label?: string;
  className?: string;
  storeId?: string | null;
  productId?: string | null;
  source?: string;
}

export function WhatsAppButton({
  phone,
  message,
  label = "Hubungi via WhatsApp",
  className,
  storeId,
  productId,
  source = "whatsapp_button",
}: WhatsAppButtonProps) {
  const href = buildWhatsAppUrl(phone, message);

  if (!href) {
    return (
      <div
        className={cn(
          "inline-flex min-h-[44px] items-center justify-center rounded-lg border border-neutral-300 bg-neutral-100 px-4 py-2.5 text-sm font-medium text-neutral-600",
          className,
        )}
      >
        Nomor WhatsApp toko belum tersedia
      </div>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => {
        if (storeId) {
          trackClickEvent({
            eventType: "whatsapp_click",
            storeId,
            productId: productId ?? null,
            source,
          });
        }
      }}
      className={cn(
        "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-whatsapp-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-whatsapp-700 active:bg-whatsapp-700",
        className,
      )}
    >
      <svg
        aria-hidden="true"
        className="h-4 w-4 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
      </svg>
      <span>{label}</span>
    </a>
  );
}
