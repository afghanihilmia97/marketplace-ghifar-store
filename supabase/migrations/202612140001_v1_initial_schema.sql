-- =============================================================================
-- Migration: 202612140001_v1_initial_schema.sql
-- Project  : Ghifar Store v1.0 (Hyperlocal Commerce Discovery Marketplace)
-- Engine   : PostgreSQL 15+ (Supabase + PostGIS + Full Text Search)
-- Notes    :
--   - Tanpa checkout, escrow, wallet, atau payment processing (WhatsApp Direct).
--   - Semua nominal memakai BIGINT (*_idr), semua waktu memakai TIMESTAMPTZ.
--   - Mendukung multi-kota & multi-kecamatan (pilot Kota Cilegon).
--   - PostGIS geography(Point, 4326) + GIST index untuk Ghifar Near You.
--   - PostgreSQL Full Text Search (tsvector + GIN) untuk pencarian & fallback AI.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- -----------------------------------------------------------------------------
-- 1. Helper Trigger Function: updated_at otomatis
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 2. Custom ENUM Types (Idempotent)
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE public.user_role AS ENUM ('customer', 'seller', 'admin');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'store_status') THEN
    CREATE TYPE public.store_status AS ENUM ('pending', 'active', 'suspended');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'product_status') THEN
    CREATE TYPE public.product_status AS ENUM ('draft', 'published', 'archived', 'rejected');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'availability_status') THEN
    CREATE TYPE public.availability_status AS ENUM ('in_stock', 'low_stock', 'out_of_stock', 'preorder');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'verification_status') THEN
    CREATE TYPE public.verification_status AS ENUM ('pending', 'approved', 'rejected');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'subscription_plan') THEN
    CREATE TYPE public.subscription_plan AS ENUM ('free', 'starter', 'pro');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'subscription_status') THEN
    CREATE TYPE public.subscription_status AS ENUM ('inactive', 'active', 'expired', 'cancelled');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'report_target_type') THEN
    CREATE TYPE public.report_target_type AS ENUM ('store', 'product', 'review', 'user');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'report_status') THEN
    CREATE TYPE public.report_status AS ENUM ('open', 'investigating', 'resolved', 'dismissed');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'click_event_type') THEN
    CREATE TYPE public.click_event_type AS ENUM (
      'product_view',
      'store_view',
      'whatsapp_click',
      'map_direction_click',
      'phone_click'
    );
  END IF;
END
$$;

-- -----------------------------------------------------------------------------
-- 3. Table: users (1-to-1 dengan auth.users)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.users (
  id          uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       text NOT NULL UNIQUE,
  full_name   text,
  avatar_url  text,
  phone       text,
  role        public.user_role NOT NULL DEFAULT 'customer',
  is_active   boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_users_role ON public.users(role);

DROP TRIGGER IF EXISTS trg_users_updated_at ON public.users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name'),
    NEW.raw_user_meta_data ->> 'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 4. Table: districts (Multi-kota & multi-kecamatan, pilot Kota Cilegon)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.districts (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city_name       text NOT NULL,
  city_slug       text NOT NULL,
  province_name   text NOT NULL,
  name            text NOT NULL,
  slug            text NOT NULL,
  is_pilot        boolean NOT NULL DEFAULT false,
  is_active       boolean NOT NULL DEFAULT true,
  center_lat      double precision CHECK (center_lat IS NULL OR (center_lat BETWEEN -90 AND 90)),
  center_lng      double precision CHECK (center_lng IS NULL OR (center_lng BETWEEN -180 AND 180)),
  seo_title       text,
  seo_description text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_districts_city_slug UNIQUE (city_slug, slug)
);

CREATE INDEX IF NOT EXISTS idx_districts_city_active ON public.districts(city_slug, is_active);
CREATE INDEX IF NOT EXISTS idx_districts_pilot ON public.districts(is_pilot) WHERE is_pilot = true;

DROP TRIGGER IF EXISTS trg_districts_updated_at ON public.districts;
CREATE TRIGGER trg_districts_updated_at
  BEFORE UPDATE ON public.districts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. Table: villages (Kelurahan / Desa dalam kecamatan)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.villages (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  district_id uuid NOT NULL REFERENCES public.districts(id) ON DELETE CASCADE,
  name        text NOT NULL,
  slug        text NOT NULL,
  postal_code text,
  is_active   boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_villages_district_slug UNIQUE (district_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_villages_district_id ON public.villages(district_id);

DROP TRIGGER IF EXISTS trg_villages_updated_at ON public.villages;
CREATE TRIGGER trg_villages_updated_at
  BEFORE UPDATE ON public.villages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. Table: stores (Profil toko & WhatsApp Direct)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stores (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id        uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  name            text NOT NULL,
  slug            text NOT NULL UNIQUE,
  description     text,
  logo_url        text,
  banner_url      text,
  whatsapp_number text,
  status          public.store_status NOT NULL DEFAULT 'pending',
  is_verified     boolean NOT NULL DEFAULT false,
  is_featured     boolean NOT NULL DEFAULT false,
  operating_hours jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_open_now     boolean NOT NULL DEFAULT true,
  seo_title       text,
  seo_description text,
  canonical_url   text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_stores_owner_id ON public.stores(owner_id);
CREATE INDEX IF NOT EXISTS idx_stores_status_open ON public.stores(status, is_open_now);
CREATE INDEX IF NOT EXISTS idx_stores_featured ON public.stores(is_featured) WHERE status = 'active' AND is_featured = true;

DROP TRIGGER IF EXISTS trg_stores_updated_at ON public.stores;
CREATE TRIGGER trg_stores_updated_at
  BEFORE UPDATE ON public.stores
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 7. Table: store_locations (Alamat + PostGIS geography Point)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.store_locations (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id     uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  district_id  uuid NOT NULL REFERENCES public.districts(id) ON DELETE RESTRICT,
  village_id   uuid REFERENCES public.villages(id) ON DELETE SET NULL,
  address_line text NOT NULL,
  postal_code  text,
  latitude     double precision CHECK (latitude IS NULL OR (latitude BETWEEN -90 AND 90)),
  longitude    double precision CHECK (longitude IS NULL OR (longitude BETWEEN -180 AND 180)),
  geom         geography(Point, 4326),
  is_primary   boolean NOT NULL DEFAULT true,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_store_locations_store_id ON public.store_locations(store_id);
CREATE INDEX IF NOT EXISTS idx_store_locations_district_id ON public.store_locations(district_id);
CREATE INDEX IF NOT EXISTS idx_store_locations_village_id ON public.store_locations(village_id);
CREATE INDEX IF NOT EXISTS idx_store_locations_geom ON public.store_locations USING GIST (geom);

CREATE OR REPLACE FUNCTION public.sync_store_location_geom()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL THEN
    NEW.geom = ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326)::geography;
  ELSE
    NEW.geom = NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_store_locations_sync_geom ON public.store_locations;
CREATE TRIGGER trg_store_locations_sync_geom
  BEFORE INSERT OR UPDATE OF latitude, longitude ON public.store_locations
  FOR EACH ROW EXECUTE FUNCTION public.sync_store_location_geom();

DROP TRIGGER IF EXISTS trg_store_locations_updated_at ON public.store_locations;
CREATE TRIGGER trg_store_locations_updated_at
  BEFORE UPDATE ON public.store_locations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 8. Table: categories (Hierarkis + SEO)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id       uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  name            text NOT NULL,
  slug            text NOT NULL UNIQUE,
  description     text,
  icon            text,
  sort_order      integer NOT NULL DEFAULT 0,
  is_active       boolean NOT NULL DEFAULT true,
  seo_title       text,
  seo_description text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_categories_not_self_parent CHECK (parent_id IS NULL OR parent_id <> id)
);

CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON public.categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_categories_active_sort ON public.categories(is_active, sort_order);

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 9. Table: products (Katalog + PostgreSQL Full Text Search)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id             uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  category_id          uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  title                text NOT NULL,
  slug                 text NOT NULL UNIQUE,
  short_description    text,
  description          text,
  price_idr            bigint NOT NULL CHECK (price_idr >= 0),
  compare_at_price_idr bigint CHECK (compare_at_price_idr IS NULL OR compare_at_price_idr >= price_idr),
  unit                 text NOT NULL DEFAULT 'pcs',
  status               public.product_status NOT NULL DEFAULT 'draft',
  is_featured          boolean NOT NULL DEFAULT false,
  search_vector        tsvector,
  seo_title            text,
  seo_description      text,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_store_id ON public.products(store_id);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_published_catalog
  ON public.products(category_id, created_at DESC)
  WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_products_published_price
  ON public.products(price_idr)
  WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_products_search_vector ON public.products USING GIN (search_vector);

CREATE OR REPLACE FUNCTION public.sync_product_search_vector()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('simple', COALESCE(NEW.title, '')), 'A') ||
    setweight(to_tsvector('simple', COALESCE(NEW.short_description, '')), 'B') ||
    setweight(to_tsvector('simple', COALESCE(NEW.description, '')), 'C');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_search_vector ON public.products;
CREATE TRIGGER trg_products_search_vector
  BEFORE INSERT OR UPDATE OF title, short_description, description ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.sync_product_search_vector();

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 10. Table: product_images
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_images (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id  uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  url         text NOT NULL,
  alt_text    text,
  sort_order  integer NOT NULL DEFAULT 0,
  is_primary  boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_images_product_id ON public.product_images(product_id, sort_order);

-- -----------------------------------------------------------------------------
-- 11. Table: product_availability (Stok & waktu konfirmasi untuk AI Assistant)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_availability (
  product_id        uuid PRIMARY KEY REFERENCES public.products(id) ON DELETE CASCADE,
  stock_qty         integer NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  status            public.availability_status NOT NULL DEFAULT 'in_stock',
  last_confirmed_at timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_availability_status ON public.product_availability(status);

DROP TRIGGER IF EXISTS trg_product_availability_updated_at ON public.product_availability;
CREATE TRIGGER trg_product_availability_updated_at
  BEFORE UPDATE ON public.product_availability
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 12. Table: favorites
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.favorites (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  product_id  uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_favorites_user_product UNIQUE (user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_favorites_user_id ON public.favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_favorites_product_id ON public.favorites(product_id);

-- -----------------------------------------------------------------------------
-- 13. Table: reviews
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reviews (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id   uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  store_id     uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  user_id      uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  rating       smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment      text,
  is_published boolean NOT NULL DEFAULT true,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_reviews_product_user UNIQUE (product_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_product_published
  ON public.reviews(product_id, created_at DESC)
  WHERE is_published = true;
CREATE INDEX IF NOT EXISTS idx_reviews_store_id ON public.reviews(store_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON public.reviews(user_id);

DROP TRIGGER IF EXISTS trg_reviews_updated_at ON public.reviews;
CREATE TRIGGER trg_reviews_updated_at
  BEFORE UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 14. Table: promotions (Promo lokal toko)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.promotions (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id       uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  product_id     uuid REFERENCES public.products(id) ON DELETE CASCADE,
  title          text NOT NULL,
  slug           text NOT NULL UNIQUE,
  description    text,
  discount_label text,
  starts_at      timestamptz NOT NULL,
  ends_at        timestamptz NOT NULL,
  is_active      boolean NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_promotions_date_range CHECK (ends_at > starts_at)
);

CREATE INDEX IF NOT EXISTS idx_promotions_store_id ON public.promotions(store_id);
CREATE INDEX IF NOT EXISTS idx_promotions_product_id ON public.promotions(product_id);
CREATE INDEX IF NOT EXISTS idx_promotions_active_window ON public.promotions(is_active, starts_at, ends_at);

DROP TRIGGER IF EXISTS trg_promotions_updated_at ON public.promotions;
CREATE TRIGGER trg_promotions_updated_at
  BEFORE UPDATE ON public.promotions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 15. Table: click_events (Analitik klik — dibedakan dari transaksi selesai)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.click_events (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type   public.click_event_type NOT NULL,
  store_id     uuid REFERENCES public.stores(id) ON DELETE SET NULL,
  product_id   uuid REFERENCES public.products(id) ON DELETE SET NULL,
  district_id  uuid REFERENCES public.districts(id) ON DELETE SET NULL,
  user_id      uuid REFERENCES public.users(id) ON DELETE SET NULL,
  session_hash text,
  source       text,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_click_events_store_type_created ON public.click_events(store_id, event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_click_events_product_type ON public.click_events(product_id, event_type);
CREATE INDEX IF NOT EXISTS idx_click_events_created_at ON public.click_events(created_at DESC);

-- -----------------------------------------------------------------------------
-- 16. Table: search_logs (Termasuk pencarian tanpa hasil)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.search_logs (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  query_text   text NOT NULL,
  district_id  uuid REFERENCES public.districts(id) ON DELETE SET NULL,
  category_id  uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  result_count integer NOT NULL DEFAULT 0 CHECK (result_count >= 0),
  user_id      uuid REFERENCES public.users(id) ON DELETE SET NULL,
  session_hash text,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_search_logs_created_at ON public.search_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_search_logs_zero_results ON public.search_logs(created_at DESC) WHERE result_count = 0;

-- -----------------------------------------------------------------------------
-- 17. Table: ai_search_logs (AI Shopping Assistant audit & cost guard)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_search_logs (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             uuid REFERENCES public.users(id) ON DELETE SET NULL,
  session_hash        text,
  prompt_text         text NOT NULL,
  extracted_intent    jsonb NOT NULL DEFAULT '{}'::jsonb,
  matched_product_ids uuid[] NOT NULL DEFAULT '{}'::uuid[],
  result_count        integer NOT NULL DEFAULT 0 CHECK (result_count >= 0),
  provider            text,
  model               text,
  used_fallback       boolean NOT NULL DEFAULT false,
  latency_ms          integer CHECK (latency_ms IS NULL OR latency_ms >= 0),
  created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_search_logs_created_at ON public.ai_search_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_search_logs_user_id ON public.ai_search_logs(user_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 18. Table: seller_verifications
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.seller_verifications (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id         uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  applicant_id     uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  business_doc_url text,
  notes            text,
  status           public.verification_status NOT NULL DEFAULT 'pending',
  reviewer_id      uuid REFERENCES public.users(id) ON DELETE SET NULL,
  review_notes     text,
  reviewed_at      timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_seller_verifications_store_id ON public.seller_verifications(store_id);
CREATE INDEX IF NOT EXISTS idx_seller_verifications_applicant_id ON public.seller_verifications(applicant_id);
CREATE INDEX IF NOT EXISTS idx_seller_verifications_status ON public.seller_verifications(status);

DROP TRIGGER IF EXISTS trg_seller_verifications_updated_at ON public.seller_verifications;
CREATE TRIGGER trg_seller_verifications_updated_at
  BEFORE UPDATE ON public.seller_verifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 19. Table: subscriptions (Monetisasi masa depan — billing nonaktif saat launch)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id        uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  plan            public.subscription_plan NOT NULL DEFAULT 'free',
  status          public.subscription_status NOT NULL DEFAULT 'active',
  price_idr       bigint NOT NULL DEFAULT 0 CHECK (price_idr >= 0),
  billing_enabled boolean NOT NULL DEFAULT false,
  starts_at       timestamptz NOT NULL DEFAULT now(),
  ends_at         timestamptz,
  approved_by     uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_store_id ON public.subscriptions(store_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON public.subscriptions(status);

DROP TRIGGER IF EXISTS trg_subscriptions_updated_at ON public.subscriptions;
CREATE TRIGGER trg_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 20. Table: reports (Laporan penyalahgunaan)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reports (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id      uuid REFERENCES public.users(id) ON DELETE SET NULL,
  target_type      public.report_target_type NOT NULL,
  target_id        uuid NOT NULL,
  reason           text NOT NULL,
  details          text,
  status           public.report_status NOT NULL DEFAULT 'open',
  resolved_by      uuid REFERENCES public.users(id) ON DELETE SET NULL,
  resolution_notes text,
  resolved_at      timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reports_status_created ON public.reports(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_reporter_id ON public.reports(reporter_id);

DROP TRIGGER IF EXISTS trg_reports_updated_at ON public.reports;
CREATE TRIGGER trg_reports_updated_at
  BEFORE UPDATE ON public.reports
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 21. Table: audit_logs (Jejak audit admin & keamanan)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id    uuid REFERENCES public.users(id) ON DELETE SET NULL,
  action      text NOT NULL,
  entity_type text NOT NULL,
  entity_id   text,
  metadata    jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip_hash     text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_created ON public.audit_logs(actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON public.audit_logs(entity_type, entity_id);

-- -----------------------------------------------------------------------------
-- 22. Table: platform_settings (Konfigurasi wilayah pilot, billing, AI, SEO)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_settings (
  key         text PRIMARY KEY,
  value       jsonb NOT NULL DEFAULT '{}'::jsonb,
  description text,
  is_public   boolean NOT NULL DEFAULT false,
  updated_by  uuid REFERENCES public.users(id) ON DELETE SET NULL,
  updated_at  timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_platform_settings_updated_at ON public.platform_settings;
CREATE TRIGGER trg_platform_settings_updated_at
  BEFORE UPDATE ON public.platform_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 23. PostGIS RPC: nearby_stores (Pencarian radius Ghifar Near You)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.nearby_stores(
  p_lat double precision,
  p_lng double precision,
  p_radius_meters integer DEFAULT 5000,
  p_limit integer DEFAULT 20
)
RETURNS TABLE (
  store_id uuid,
  store_name text,
  store_slug text,
  district_id uuid,
  address_line text,
  latitude double precision,
  longitude double precision,
  distance_meters double precision
)
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT
    s.id AS store_id,
    s.name AS store_name,
    s.slug AS store_slug,
    sl.district_id,
    sl.address_line,
    sl.latitude,
    sl.longitude,
    ST_Distance(
      sl.geom,
      ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography
    ) AS distance_meters
  FROM public.store_locations sl
  JOIN public.stores s ON s.id = sl.store_id
  WHERE s.status = 'active'
    AND sl.geom IS NOT NULL
    AND ST_DWithin(
      sl.geom,
      ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography,
      GREATEST(100, LEAST(p_radius_meters, 50000))
    )
  ORDER BY distance_meters ASC
  LIMIT GREATEST(1, LEAST(p_limit, 100));
$$;
