export type NearYouDistrictOption = {
  id: string;
  name: string;
  slug: string;
  cityName: string;
  citySlug: string;
  isPilot: boolean;
  centerLat: number | null;
  centerLng: number | null;
};

export type NearbyStoreItem = {
  storeId: string;
  storeName: string;
  storeSlug: string;
  districtId: string;
  districtName: string | null;
  cityName: string | null;
  addressLine: string;
  latitude: number | null;
  longitude: number | null;
  distanceMeters: number | null;
  whatsappNumber: string | null;
  isVerified: boolean;
  isOpenNow: boolean;
};
