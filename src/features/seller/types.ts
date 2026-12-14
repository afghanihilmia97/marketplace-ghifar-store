import type {
  AvailabilityStatus,
  ProductStatus,
  StoreStatus,
  VerificationStatus,
} from "@/types/database";

export type DayHours = {
  open: string;
  close: string;
  closed: boolean;
};

export type OperatingHoursMap = Record<
  "senin" | "selasa" | "rabu" | "kamis" | "jumat" | "sabtu" | "minggu",
  DayHours
>;

export const DEFAULT_OPERATING_HOURS: OperatingHoursMap = {
  senin: { open: "08:00", close: "20:00", closed: false },
  selasa: { open: "08:00", close: "20:00", closed: false },
  rabu: { open: "08:00", close: "20:00", closed: false },
  kamis: { open: "08:00", close: "20:00", closed: false },
  jumat: { open: "08:00", close: "20:00", closed: false },
  sabtu: { open: "08:00", close: "20:00", closed: false },
  minggu: { open: "09:00", close: "17:00", closed: false },
};

export type SellerStoreLocation = {
  id: string;
  districtId: string;
  districtName: string | null;
  cityName: string | null;
  villageId: string | null;
  villageName: string | null;
  addressLine: string;
  postalCode: string | null;
  latitude: number | null;
  longitude: number | null;
};

export type SellerVerificationSummary = {
  id: string;
  status: VerificationStatus;
  businessDocUrl: string | null;
  notes: string | null;
  reviewNotes: string | null;
  reviewedAt: string | null;
  createdAt: string;
};

export type SellerStoreDetail = {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  whatsappNumber: string | null;
  status: StoreStatus;
  isVerified: boolean;
  isOpenNow: boolean;
  fulfillmentOptions: string[];
  referralCode: string | null;
  operatingHours: OperatingHoursMap;
  seoTitle: string | null;
  seoDescription: string | null;
  location: SellerStoreLocation | null;
  latestVerification: SellerVerificationSummary | null;
  createdAt: string;
  updatedAt: string;
};

export type SellerDashboardStats = {
  totalProducts: number;
  publishedProducts: number;
  draftProducts: number;
  lowOrOutStockProducts: number;
  staleStockProducts: number;
  storeViews: number;
  productViews: number;
  whatsappClicks: number;
  mapDirectionClicks: number;
};

export type DistrictOption = {
  id: string;
  name: string;
  cityName: string;
  isPilot: boolean;
};

export type VillageOption = {
  id: string;
  districtId: string;
  name: string;
  postalCode: string | null;
};

export type CategoryOption = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
};

export type SellerProductListItem = {
  id: string;
  title: string;
  slug: string;
  priceIdr: number;
  compareAtPriceIdr: number | null;
  unit: string;
  status: ProductStatus;
  categoryName: string;
  primaryImageUrl: string | null;
  stockQty: number;
  availabilityStatus: AvailabilityStatus;
  lastConfirmedAt: string | null;
  updatedAt: string;
};

export type SellerProductImageItem = {
  id: string;
  url: string;
  altText: string | null;
  sortOrder: number;
  isPrimary: boolean;
};

export type SellerProductDetail = {
  id: string;
  storeId: string;
  categoryId: string;
  title: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  priceIdr: number;
  compareAtPriceIdr: number | null;
  unit: string;
  status: ProductStatus;
  variants: string[];
  isCustomPrice: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  stockQty: number;
  availabilityStatus: AvailabilityStatus;
  lastConfirmedAt: string | null;
  images: SellerProductImageItem[];
};

export type SellerActionState = {
  status: "idle" | "error" | "success";
  message: string | null;
  fieldErrors?: Record<string, string>;
};

export const INITIAL_SELLER_ACTION_STATE: SellerActionState = {
  status: "idle",
  message: null,
};
