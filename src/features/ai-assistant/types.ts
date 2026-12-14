import type { AvailabilityStatus } from "@/types/database";

export type ExtractedShoppingIntent = {
  keywords: string[];
  maxPriceIdr: number | null;
  minPriceIdr: number | null;
  districtQuery: string | null;
  openOnly: boolean;
  inStockOnly: boolean;
};

export type GroundedProductRecommendation = {
  id: string;
  title: string;
  slug: string;
  priceIdr: number;
  unit: string;
  shortDescription: string | null;
  categoryName: string;
  storeId: string;
  storeName: string;
  storeSlug: string;
  storeWhatsapp: string | null;
  storeIsOpenNow: boolean;
  storeIsVerified: boolean;
  districtName: string | null;
  cityName: string | null;
  stockQty: number | null;
  availabilityStatus: AvailabilityStatus | null;
  lastConfirmedAt: string | null;
  primaryImageUrl: string | null;
};

export type AssistantSearchResponse = {
  summary: string;
  intent: ExtractedShoppingIntent;
  products: GroundedProductRecommendation[];
  usedFallback: boolean;
  provider: string;
  remainingQuota: number;
  disclaimer: string;
};
