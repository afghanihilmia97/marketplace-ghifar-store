import type { ExtractedShoppingIntent } from "@/features/ai-assistant/types";

const STOP_WORDS = new Set([
  "cari",
  "carikan",
  "tolong",
  "mau",
  "beli",
  "ada",
  "yang",
  "di",
  "daerah",
  "kecamatan",
  "kota",
  "sekitar",
  "dekat",
  "terdekat",
  "bawah",
  "dibawah",
  "maksimal",
  "max",
  "kurang",
  "dari",
  "harga",
  "murah",
  "buka",
  "sekarang",
  "masih",
  "tersedia",
  "ready",
  "stok",
  "toko",
  "produk",
  "dong",
  "ya",
  "nih",
  "untuk",
  "dan",
  "atau",
  "dengan",
  "rp",
  "idr",
  "rupiah",
]);

function parseIndonesianPrice(amountText: string, unitText?: string): number | null {
  const cleaned = amountText.replace(/\./g, "").replace(",", ".");
  const base = Number(cleaned);
  if (!Number.isFinite(base) || base <= 0) return null;

  const unit = (unitText ?? "").toLowerCase();
  if (unit === "rb" || unit === "ribu" || unit === "k") {
    return Math.round(base * 1000);
  }
  if (unit === "jt" || unit === "juta") {
    return Math.round(base * 1000000);
  }
  return Math.round(base);
}

/**
 * Parser intent deterministik berbahasa Indonesia.
 * Digunakan sebagai fallback utama ketika API AI tidak dikonfigurasi atau gagal.
 */
export function parseIndonesianShoppingIntent(
  prompt: string,
  knownDistrictNames: string[] = [],
): ExtractedShoppingIntent {
  const normalized = prompt.trim().toLowerCase();

  let maxPriceIdr: number | null = null;
  const maxPriceMatch = normalized.match(
    /(?:di\s*bawah|dibawah|maksimal|maks|max|kurang\s+dari|budget|<)\s*(?:rp\.?\s*)?(\d+(?:[.,]\d+)?)\s*(rb|ribu|k|jt|juta)?\b/i,
  );
  if (maxPriceMatch?.[1]) {
    maxPriceIdr = parseIndonesianPrice(maxPriceMatch[1], maxPriceMatch[2]);
  }

  let minPriceIdr: number | null = null;
  const minPriceMatch = normalized.match(
    /(?:di\s*atas|diatas|minimal|min|mulai|>)\s*(?:rp\.?\s*)?(\d+(?:[.,]\d+)?)\s*(rb|ribu|k|jt|juta)?\b/i,
  );
  if (minPriceMatch?.[1]) {
    minPriceIdr = parseIndonesianPrice(minPriceMatch[1], minPriceMatch[2]);
  }

  let districtQuery: string | null = null;
  for (const name of knownDistrictNames) {
    const candidate = name.trim().toLowerCase();
    if (candidate.length >= 3 && normalized.includes(candidate)) {
      districtQuery = name;
      break;
    }
  }

  const openOnly = /\b(buka|sedang buka|buka sekarang)\b/i.test(normalized);
  const inStockOnly = /\b(ready|tersedia|ada stok)\b/i.test(normalized);

  // Bersihkan frasa harga & nama wilayah sebelum mengambil kata kunci produk
  let cleanedForKeywords = normalized
    .replace(
      /(?:di\s*bawah|dibawah|maksimal|maks|max|kurang\s+dari|budget|di\s*atas|diatas|minimal|min|mulai|<|>)\s*(?:rp\.?\s*)?\d+(?:[.,]\d+)?\s*(?:rb|ribu|k|jt|juta)?/gi,
      " ",
    )
    .replace(/[^a-z0-9\s]/g, " ");

  if (districtQuery) {
    cleanedForKeywords = cleanedForKeywords.replace(
      new RegExp(districtQuery.toLowerCase(), "g"),
      " ",
    );
  }

  const keywords = Array.from(
    new Set(
      cleanedForKeywords
        .split(/\s+/)
        .map((w) => w.trim())
        .filter((w) => w.length >= 2 && !STOP_WORDS.has(w) && !/^\d+$/.test(w)),
    ),
  ).slice(0, 6);

  return {
    keywords,
    maxPriceIdr,
    minPriceIdr,
    districtQuery,
    openOnly,
    inStockOnly,
  };
}
