import type {
  ProductStatus,
  ReportStatus,
  StoreStatus,
  VerificationStatus,
} from "@/types/database";

export type AdminOverviewStats = {
  totalUsers: number;
  totalStores: number;
  pendingStores: number;
  activeStores: number;
  pendingVerifications: number;
  totalProducts: number;
  publishedProducts: number;
  openReports: number;
  activeDistricts: number;
  activeCategories: number;
};

export type AdminStoreItem = {
  id: string;
  name: string;
  slug: string;
  ownerEmail: string;
  ownerName: string | null;
  whatsappNumber: string | null;
  districtLabel: string | null;
  status: StoreStatus;
  isVerified: boolean;
  isFeatured: boolean;
  isOpenNow: boolean;
  productCount: number;
  createdAt: string;
};

export type AdminVerificationItem = {
  id: string;
  storeId: string;
  storeName: string;
  storeSlug: string;
  applicantEmail: string;
  businessDocUrl: string | null;
  notes: string | null;
  status: VerificationStatus;
  reviewNotes: string | null;
  createdAt: string;
};

export type AdminProductItem = {
  id: string;
  title: string;
  slug: string;
  storeName: string;
  storeStatus: StoreStatus;
  categoryName: string;
  priceIdr: number;
  unit: string;
  status: ProductStatus;
  isFeatured: boolean;
  updatedAt: string;
};

export type AdminDistrictItem = {
  id: string;
  cityName: string;
  citySlug: string;
  provinceName: string;
  name: string;
  slug: string;
  isPilot: boolean;
  isActive: boolean;
  villageCount: number;
};

export type AdminCategoryItem = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  parentName: string | null;
  sortOrder: number;
  isActive: boolean;
};

export type AdminReportItem = {
  id: string;
  targetType: string;
  targetId: string;
  reason: string;
  details: string | null;
  status: ReportStatus;
  createdAt: string;
};

export type AdminAuditLogItem = {
  id: string;
  actorEmail: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
};

export type AdminUserItem = {
  id: string;
  email: string;
  fullName: string | null;
  phone: string | null;
  role: "customer" | "seller" | "admin";
  isActive: boolean;
  createdAt: string;
};

export type AdminAnalyticsData = {
  totalStoreViews: number;
  totalProductViews: number;
  totalWhatsappClicks: number;
  totalMapClicks: number;
  totalCatalogSearches: number;
  totalAiSearches: number;
  topQueries: Array<{ query: string; count: number }>;
  zeroResultQueries: Array<{ query: string; count: number }>;
};

export type AdminPlatformSettingItem = {
  key: string;
  valueText: string;
  description: string | null;
  isPublic: boolean;
  updatedAt: string;
};

export type AdminActionState = {
  status: "idle" | "error" | "success";
  message: string | null;
};

export const INITIAL_ADMIN_ACTION_STATE: AdminActionState = {
  status: "idle",
  message: null,
};
