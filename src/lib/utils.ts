import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { AvailabilityStatus } from "@/types/database";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatIdr(amountIdr: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amountIdr);
}

export function formatStoreLocation(
  districtName: string | null | undefined,
  cityName: string | null | undefined,
): string | null {
  const parts = [districtName?.trim(), cityName?.trim()].filter(
    (part): part is string => Boolean(part),
  );
  return parts.length > 0 ? parts.join(", ") : null;
}

/**
 * Normalisasi nomor WhatsApp Indonesia ke format E.164 tanpa tanda "+" (contoh: 62812...).
 */
export function normalizeWhatsAppNumber(
  rawPhone: string | null | undefined,
): string | null {
  if (!rawPhone) return null;
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length < 9 || digits.length > 15) return null;

  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith("8")) {
    return `62${digits}`;
  }
  return digits;
}

export function buildWhatsAppUrl(
  rawPhone: string | null | undefined,
  message: string,
): string | null {
  const normalized = normalizeWhatsAppNumber(rawPhone);
  if (!normalized) return null;
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${normalized}?text=${encoded}`;
}

export function getAvailabilityLabel(status: AvailabilityStatus): string {
  switch (status) {
    case "in_stock":
      return "Tersedia";
    case "low_stock":
      return "Stok Terbatas";
    case "out_of_stock":
      return "Stok Habis";
    case "preorder":
      return "Pre-Order";
  }
}

export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "GS";
  const first = words[0]?.[0] ?? "";
  const second = words[1]?.[0] ?? words[0]?.[1] ?? "";
  return `${first}${second}`.toUpperCase();
}

export function getFulfillmentLabel(code: string): string | null {
  switch (code) {
    case "pickup":
      return "Ambil di Toko";
    case "local_delivery":
      return "Antar Lokal";
    case "cod":
      return "Bayar di Tempat (COD)";
    default:
      return null;
  }
}
