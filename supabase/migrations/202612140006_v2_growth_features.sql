-- =============================================================================
-- Migration: 202612140006_v2_growth_features.sql
-- Project  : Ghifar Store v2.0 (17 Fitur Pembeda Hyperlocal)
-- Purpose  :
--   - Varian sederhana & mode harga jasa custom pada products (#8, #13)
--   - Kode referral UMKM pada stores (#10)
--   - Tabel buyer_requests (Papan Permintaan Pembeli #6)
--   - Tabel collections & collection_products (Kurasi Koleksi Admin #17)
--   - Tabel notifications (Pusat Notifikasi In-App #11)
-- =============================================================================

-- 1. Kolom tambahan pada products (Varian & Harga Jasa Custom)
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS variants text[] NOT NULL DEFAULT ARRAY[]::text[],
  ADD COLUMN IF NOT EXISTS is_custom_price boolean NOT NULL DEFAULT false;

-- 2. Kolom tambahan pada stores (Referral UMKM)
ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS referral_code text,
  ADD COLUMN IF NOT EXISTS referred_by_code text;

CREATE UNIQUE INDEX IF NOT EXISTS uq_stores_referral_code
  ON public.stores(referral_code)
  WHERE referral_code IS NOT NULL;

-- Isi kode referral otomatis untuk toko yang sudah ada
UPDATE public.stores
SET referral_code = upper(substr(replace(id::text, '-', ''), 1, 8))
WHERE referral_code IS NULL;

-- 3. Tabel buyer_requests (Papan Permintaan Barang / Jasa Lokal)
CREATE TABLE IF NOT EXISTS public.buyer_requests (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid REFERENCES public.users(id) ON DELETE SET NULL,
  requester_name  text NOT NULL,
  whatsapp_number text NOT NULL,
  district_id     uuid REFERENCES public.districts(id) ON DELETE SET NULL,
  category_id     uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  title           text NOT NULL,
  details         text,
  budget_idr      bigint CHECK (budget_idr IS NULL OR budget_idr >= 0),
  status          text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'fulfilled', 'closed')),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_buyer_requests_status ON public.buyer_requests(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_buyer_requests_district ON public.buyer_requests(district_id);

DROP TRIGGER IF EXISTS trg_buyer_requests_updated_at ON public.buyer_requests;
CREATE TRIGGER trg_buyer_requests_updated_at
  BEFORE UPDATE ON public.buyer_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.buyer_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "buyer_requests_select_public" ON public.buyer_requests;
CREATE POLICY "buyer_requests_select_public"
  ON public.buyer_requests FOR SELECT TO anon, authenticated
  USING (status = 'open' OR user_id = (SELECT auth.uid()) OR public.is_admin());

DROP POLICY IF EXISTS "buyer_requests_insert_any" ON public.buyer_requests;
CREATE POLICY "buyer_requests_insert_any"
  ON public.buyer_requests FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'open'
    AND (user_id IS NULL OR user_id = (SELECT auth.uid()))
  );

DROP POLICY IF EXISTS "buyer_requests_manage_own_or_admin" ON public.buyer_requests;
CREATE POLICY "buyer_requests_manage_own_or_admin"
  ON public.buyer_requests FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_admin())
  WITH CHECK (user_id = (SELECT auth.uid()) OR public.is_admin());

-- 4. Tabel collections & collection_products (Kurasi Koleksi Tematik Admin)
CREATE TABLE IF NOT EXISTS public.collections (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title       text NOT NULL,
  slug        text NOT NULL UNIQUE,
  description text,
  is_active   boolean NOT NULL DEFAULT true,
  sort_order  integer NOT NULL DEFAULT 10,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.collection_products (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id uuid NOT NULL REFERENCES public.collections(id) ON DELETE CASCADE,
  product_id    uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sort_order    integer NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (collection_id, product_id)
);

ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "collections_select_public" ON public.collections;
CREATE POLICY "collections_select_public"
  ON public.collections FOR SELECT TO anon, authenticated
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "collections_admin_all" ON public.collections;
CREATE POLICY "collections_admin_all"
  ON public.collections FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "collection_products_select_public" ON public.collection_products;
CREATE POLICY "collection_products_select_public"
  ON public.collection_products FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "collection_products_admin_all" ON public.collection_products;
CREATE POLICY "collection_products_admin_all"
  ON public.collection_products FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5. Tabel notifications (Pusat Notifikasi In-App Seller & Admin)
CREATE TABLE IF NOT EXISTS public.notifications (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title      text NOT NULL,
  body       text,
  href       text,
  is_read    boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_read
  ON public.notifications(user_id, is_read, created_at DESC);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
CREATE POLICY "notifications_select_own"
  ON public.notifications FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_admin());

DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own"
  ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "notifications_insert_admin_or_self" ON public.notifications;
CREATE POLICY "notifications_insert_admin_or_self"
  ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR user_id = (SELECT auth.uid()));

-- 6. Grants untuk tabel baru
GRANT SELECT, INSERT ON public.buyer_requests TO anon;
GRANT SELECT ON public.collections, public.collection_products TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.buyer_requests, public.collections, public.collection_products, public.notifications TO authenticated;
GRANT ALL ON public.buyer_requests, public.collections, public.collection_products, public.notifications TO service_role;
