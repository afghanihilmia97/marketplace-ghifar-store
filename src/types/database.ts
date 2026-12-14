export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "customer" | "seller" | "admin";
export type StoreStatus = "pending" | "active" | "suspended";
export type ProductStatus = "draft" | "published" | "archived" | "rejected";
export type AvailabilityStatus =
  | "in_stock"
  | "low_stock"
  | "out_of_stock"
  | "preorder";
export type VerificationStatus = "pending" | "approved" | "rejected";
export type SubscriptionPlan = "free" | "starter" | "pro";
export type SubscriptionStatus =
  | "inactive"
  | "active"
  | "expired"
  | "cancelled";
export type ReportTargetType = "store" | "product" | "review" | "user";
export type ReportStatus = "open" | "investigating" | "resolved" | "dismissed";
export type ClickEventType =
  | "product_view"
  | "store_view"
  | "whatsapp_click"
  | "map_direction_click"
  | "phone_click";

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "12";
  };
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          phone: string | null;
          role: UserRole;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          phone?: string | null;
          role?: UserRole;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          phone?: string | null;
          role?: UserRole;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      districts: {
        Row: {
          id: string;
          city_name: string;
          city_slug: string;
          province_name: string;
          name: string;
          slug: string;
          is_pilot: boolean;
          is_active: boolean;
          center_lat: number | null;
          center_lng: number | null;
          seo_title: string | null;
          seo_description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          city_name: string;
          city_slug: string;
          province_name: string;
          name: string;
          slug: string;
          is_pilot?: boolean;
          is_active?: boolean;
          center_lat?: number | null;
          center_lng?: number | null;
          seo_title?: string | null;
          seo_description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          city_name?: string;
          city_slug?: string;
          province_name?: string;
          name?: string;
          slug?: string;
          is_pilot?: boolean;
          is_active?: boolean;
          center_lat?: number | null;
          center_lng?: number | null;
          seo_title?: string | null;
          seo_description?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      villages: {
        Row: {
          id: string;
          district_id: string;
          name: string;
          slug: string;
          postal_code: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          district_id: string;
          name: string;
          slug: string;
          postal_code?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          district_id?: string;
          name?: string;
          slug?: string;
          postal_code?: string | null;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      stores: {
        Row: {
          id: string;
          owner_id: string;
          name: string;
          slug: string;
          description: string | null;
          logo_url: string | null;
          banner_url: string | null;
          whatsapp_number: string | null;
          status: StoreStatus;
          is_verified: boolean;
          is_featured: boolean;
          operating_hours: Json;
          is_open_now: boolean;
          fulfillment_options: string[];
          referral_code: string | null;
          referred_by_code: string | null;
          seo_title: string | null;
          seo_description: string | null;
          canonical_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          name: string;
          slug: string;
          description?: string | null;
          logo_url?: string | null;
          banner_url?: string | null;
          whatsapp_number?: string | null;
          status?: StoreStatus;
          is_verified?: boolean;
          is_featured?: boolean;
          operating_hours?: Json;
          is_open_now?: boolean;
          fulfillment_options?: string[];
          referral_code?: string | null;
          referred_by_code?: string | null;
          seo_title?: string | null;
          seo_description?: string | null;
          canonical_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          slug?: string;
          description?: string | null;
          logo_url?: string | null;
          banner_url?: string | null;
          whatsapp_number?: string | null;
          status?: StoreStatus;
          is_verified?: boolean;
          is_featured?: boolean;
          operating_hours?: Json;
          is_open_now?: boolean;
          fulfillment_options?: string[];
          referral_code?: string | null;
          referred_by_code?: string | null;
          seo_title?: string | null;
          seo_description?: string | null;
          canonical_url?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      store_locations: {
        Row: {
          id: string;
          store_id: string;
          district_id: string;
          village_id: string | null;
          address_line: string;
          postal_code: string | null;
          latitude: number | null;
          longitude: number | null;
          geom: unknown;
          is_primary: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          store_id: string;
          district_id: string;
          village_id?: string | null;
          address_line: string;
          postal_code?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          is_primary?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          district_id?: string;
          village_id?: string | null;
          address_line?: string;
          postal_code?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          is_primary?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          parent_id: string | null;
          name: string;
          slug: string;
          description: string | null;
          icon: string | null;
          sort_order: number;
          is_active: boolean;
          seo_title: string | null;
          seo_description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          parent_id?: string | null;
          name: string;
          slug: string;
          description?: string | null;
          icon?: string | null;
          sort_order?: number;
          is_active?: boolean;
          seo_title?: string | null;
          seo_description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          parent_id?: string | null;
          name?: string;
          slug?: string;
          description?: string | null;
          icon?: string | null;
          sort_order?: number;
          is_active?: boolean;
          seo_title?: string | null;
          seo_description?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          store_id: string;
          category_id: string;
          title: string;
          slug: string;
          short_description: string | null;
          description: string | null;
          price_idr: number;
          compare_at_price_idr: number | null;
          unit: string;
          status: ProductStatus;
          is_featured: boolean;
          variants: string[];
          is_custom_price: boolean;
          search_vector: unknown;
          seo_title: string | null;
          seo_description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          store_id: string;
          category_id: string;
          title: string;
          slug: string;
          short_description?: string | null;
          description?: string | null;
          price_idr: number;
          compare_at_price_idr?: number | null;
          unit?: string;
          status?: ProductStatus;
          is_featured?: boolean;
          variants?: string[];
          is_custom_price?: boolean;
          seo_title?: string | null;
          seo_description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string;
          title?: string;
          slug?: string;
          short_description?: string | null;
          description?: string | null;
          price_idr?: number;
          compare_at_price_idr?: number | null;
          unit?: string;
          status?: ProductStatus;
          is_featured?: boolean;
          variants?: string[];
          is_custom_price?: boolean;
          seo_title?: string | null;
          seo_description?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      product_images: {
        Row: {
          id: string;
          product_id: string;
          url: string;
          alt_text: string | null;
          sort_order: number;
          is_primary: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          url: string;
          alt_text?: string | null;
          sort_order?: number;
          is_primary?: boolean;
          created_at?: string;
        };
        Update: {
          url?: string;
          alt_text?: string | null;
          sort_order?: number;
          is_primary?: boolean;
        };
        Relationships: [];
      };
      product_availability: {
        Row: {
          product_id: string;
          stock_qty: number;
          status: AvailabilityStatus;
          last_confirmed_at: string;
          updated_at: string;
        };
        Insert: {
          product_id: string;
          stock_qty?: number;
          status?: AvailabilityStatus;
          last_confirmed_at?: string;
          updated_at?: string;
        };
        Update: {
          stock_qty?: number;
          status?: AvailabilityStatus;
          last_confirmed_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      favorites: {
        Row: {
          id: string;
          user_id: string;
          product_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          product_id: string;
          created_at?: string;
        };
        Update: { [_ in never]: never };
        Relationships: [];
      };
      reviews: {
        Row: {
          id: string;
          product_id: string;
          store_id: string;
          user_id: string;
          rating: number;
          comment: string | null;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          store_id: string;
          user_id: string;
          rating: number;
          comment?: string | null;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          rating?: number;
          comment?: string | null;
          is_published?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      promotions: {
        Row: {
          id: string;
          store_id: string;
          product_id: string | null;
          title: string;
          slug: string;
          description: string | null;
          discount_label: string | null;
          starts_at: string;
          ends_at: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          store_id: string;
          product_id?: string | null;
          title: string;
          slug: string;
          description?: string | null;
          discount_label?: string | null;
          starts_at: string;
          ends_at: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          slug?: string;
          description?: string | null;
          discount_label?: string | null;
          starts_at?: string;
          ends_at?: string;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      click_events: {
        Row: {
          id: string;
          event_type: ClickEventType;
          store_id: string | null;
          product_id: string | null;
          district_id: string | null;
          user_id: string | null;
          session_hash: string | null;
          source: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          event_type: ClickEventType;
          store_id?: string | null;
          product_id?: string | null;
          district_id?: string | null;
          user_id?: string | null;
          session_hash?: string | null;
          source?: string | null;
          created_at?: string;
        };
        Update: { [_ in never]: never };
        Relationships: [];
      };
      search_logs: {
        Row: {
          id: string;
          query_text: string;
          district_id: string | null;
          category_id: string | null;
          result_count: number;
          user_id: string | null;
          session_hash: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          query_text: string;
          district_id?: string | null;
          category_id?: string | null;
          result_count?: number;
          user_id?: string | null;
          session_hash?: string | null;
          created_at?: string;
        };
        Update: { [_ in never]: never };
        Relationships: [];
      };
      ai_search_logs: {
        Row: {
          id: string;
          user_id: string | null;
          session_hash: string | null;
          prompt_text: string;
          extracted_intent: Json;
          matched_product_ids: string[];
          result_count: number;
          provider: string | null;
          model: string | null;
          used_fallback: boolean;
          latency_ms: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          session_hash?: string | null;
          prompt_text: string;
          extracted_intent?: Json;
          matched_product_ids?: string[];
          result_count?: number;
          provider?: string | null;
          model?: string | null;
          used_fallback?: boolean;
          latency_ms?: number | null;
          created_at?: string;
        };
        Update: { [_ in never]: never };
        Relationships: [];
      };
      seller_verifications: {
        Row: {
          id: string;
          store_id: string;
          applicant_id: string;
          business_doc_url: string | null;
          notes: string | null;
          status: VerificationStatus;
          reviewer_id: string | null;
          review_notes: string | null;
          reviewed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          store_id: string;
          applicant_id: string;
          business_doc_url?: string | null;
          notes?: string | null;
          status?: VerificationStatus;
          reviewer_id?: string | null;
          review_notes?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          business_doc_url?: string | null;
          notes?: string | null;
          status?: VerificationStatus;
          reviewer_id?: string | null;
          review_notes?: string | null;
          reviewed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      subscriptions: {
        Row: {
          id: string;
          store_id: string;
          plan: SubscriptionPlan;
          status: SubscriptionStatus;
          price_idr: number;
          billing_enabled: boolean;
          starts_at: string;
          ends_at: string | null;
          approved_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          store_id: string;
          plan?: SubscriptionPlan;
          status?: SubscriptionStatus;
          price_idr?: number;
          billing_enabled?: boolean;
          starts_at?: string;
          ends_at?: string | null;
          approved_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          plan?: SubscriptionPlan;
          status?: SubscriptionStatus;
          price_idr?: number;
          billing_enabled?: boolean;
          starts_at?: string;
          ends_at?: string | null;
          approved_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      reports: {
        Row: {
          id: string;
          reporter_id: string | null;
          target_type: ReportTargetType;
          target_id: string;
          reason: string;
          details: string | null;
          status: ReportStatus;
          resolved_by: string | null;
          resolution_notes: string | null;
          resolved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          reporter_id?: string | null;
          target_type: ReportTargetType;
          target_id: string;
          reason: string;
          details?: string | null;
          status?: ReportStatus;
          resolved_by?: string | null;
          resolution_notes?: string | null;
          resolved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: ReportStatus;
          resolved_by?: string | null;
          resolution_notes?: string | null;
          resolved_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          actor_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          metadata: Json;
          ip_hash: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_id?: string | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          metadata?: Json;
          ip_hash?: string | null;
          created_at?: string;
        };
        Update: { [_ in never]: never };
        Relationships: [];
      };
      platform_settings: {
        Row: {
          key: string;
          value: Json;
          description: string | null;
          is_public: boolean;
          updated_by: string | null;
          updated_at: string;
        };
        Insert: {
          key: string;
          value?: Json;
          description?: string | null;
          is_public?: boolean;
          updated_by?: string | null;
          updated_at?: string;
        };
        Update: {
          value?: Json;
          description?: string | null;
          is_public?: boolean;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      buyer_requests: {
        Row: {
          id: string;
          user_id: string | null;
          requester_name: string;
          whatsapp_number: string;
          district_id: string | null;
          category_id: string | null;
          title: string;
          details: string | null;
          budget_idr: number | null;
          status: "open" | "fulfilled" | "closed";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          requester_name: string;
          whatsapp_number: string;
          district_id?: string | null;
          category_id?: string | null;
          title: string;
          details?: string | null;
          budget_idr?: number | null;
          status?: "open" | "fulfilled" | "closed";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          details?: string | null;
          budget_idr?: number | null;
          status?: "open" | "fulfilled" | "closed";
          updated_at?: string;
        };
        Relationships: [];
      };
      collections: {
        Row: {
          id: string;
          title: string;
          slug: string;
          description: string | null;
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          slug: string;
          description?: string | null;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          slug?: string;
          description?: string | null;
          is_active?: boolean;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      collection_products: {
        Row: {
          id: string;
          collection_id: string;
          product_id: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          collection_id: string;
          product_id: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          sort_order?: number;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          body: string | null;
          href: string | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          body?: string | null;
          href?: string | null;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          is_read?: boolean;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      is_admin: {
        Args: { [_ in never]: never };
        Returns: boolean;
      };
      owns_store: {
        Args: { p_store_id: string };
        Returns: boolean;
      };
      nearby_stores: {
        Args: {
          p_lat: number;
          p_lng: number;
          p_radius_meters?: number;
          p_limit?: number;
        };
        Returns: {
          store_id: string;
          store_name: string;
          store_slug: string;
          district_id: string;
          address_line: string;
          latitude: number | null;
          longitude: number | null;
          distance_meters: number;
        }[];
      };
    };
    Enums: {
      user_role: UserRole;
      store_status: StoreStatus;
      product_status: ProductStatus;
      availability_status: AvailabilityStatus;
      verification_status: VerificationStatus;
      subscription_plan: SubscriptionPlan;
      subscription_status: SubscriptionStatus;
      report_target_type: ReportTargetType;
      report_status: ReportStatus;
      click_event_type: ClickEventType;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
