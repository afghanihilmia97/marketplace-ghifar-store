-- =============================================================================
-- Migration: 202612140002_v1_rls_policies.sql
-- Project  : Ghifar Store v1.0 (Hardened Row Level Security)
-- Notes    :
--   - RLS aktif pada SEMUA 20 tabel di schema public.
--   - Semua pemanggilan auth.uid() dibungkus (SELECT auth.uid()).
--   - Policy TO anon dan TO authenticated dipisah eksplisit agar anon tidak
--     pernah memicu eksekusi helper SECURITY DEFINER.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 0. Security Helper Functions
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users
    WHERE id = (SELECT auth.uid())
      AND role = 'admin'
      AND is_active = true
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.owns_store(p_store_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.stores
    WHERE id = p_store_id
      AND owner_id = (SELECT auth.uid())
  );
$$;

REVOKE ALL ON FUNCTION public.owns_store(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.owns_store(uuid) TO authenticated;

-- -----------------------------------------------------------------------------
-- 1. Enable RLS on all 20 tables
-- -----------------------------------------------------------------------------
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.villages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.click_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_search_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seller_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 2. Policies: users (Cegah eskalasi role & is_active)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "users_select_own_or_admin" ON public.users;
CREATE POLICY "users_select_own_or_admin"
  ON public.users FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()) OR public.is_admin());

DROP POLICY IF EXISTS "users_update_own_safe" ON public.users;
CREATE POLICY "users_update_own_safe"
  ON public.users FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (
    id = (SELECT auth.uid())
    AND role = (SELECT u.role FROM public.users u WHERE u.id = (SELECT auth.uid()))
    AND is_active = (SELECT u.is_active FROM public.users u WHERE u.id = (SELECT auth.uid()))
  );

DROP POLICY IF EXISTS "users_admin_all" ON public.users;
CREATE POLICY "users_admin_all"
  ON public.users FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- -----------------------------------------------------------------------------
-- 3. Policies: districts & villages
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "districts_select_anon" ON public.districts;
CREATE POLICY "districts_select_anon"
  ON public.districts FOR SELECT TO anon
  USING (is_active = true);

DROP POLICY IF EXISTS "districts_select_auth" ON public.districts;
CREATE POLICY "districts_select_auth"
  ON public.districts FOR SELECT TO authenticated
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "districts_admin_manage" ON public.districts;
CREATE POLICY "districts_admin_manage"
  ON public.districts FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "villages_select_anon" ON public.villages;
CREATE POLICY "villages_select_anon"
  ON public.villages FOR SELECT TO anon
  USING (is_active = true);

DROP POLICY IF EXISTS "villages_select_auth" ON public.villages;
CREATE POLICY "villages_select_auth"
  ON public.villages FOR SELECT TO authenticated
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "villages_admin_manage" ON public.villages;
CREATE POLICY "villages_admin_manage"
  ON public.villages FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- -----------------------------------------------------------------------------
-- 4. Policies: stores & store_locations
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "stores_select_anon" ON public.stores;
CREATE POLICY "stores_select_anon"
  ON public.stores FOR SELECT TO anon
  USING (status = 'active');

DROP POLICY IF EXISTS "stores_select_auth" ON public.stores;
CREATE POLICY "stores_select_auth"
  ON public.stores FOR SELECT TO authenticated
  USING (status = 'active' OR owner_id = (SELECT auth.uid()) OR public.is_admin());

DROP POLICY IF EXISTS "stores_insert_owner" ON public.stores;
CREATE POLICY "stores_insert_owner"
  ON public.stores FOR INSERT TO authenticated
  WITH CHECK (
    owner_id = (SELECT auth.uid())
    AND status = 'pending'
    AND is_verified = false
    AND is_featured = false
  );

DROP POLICY IF EXISTS "stores_update_owner_or_admin" ON public.stores;
CREATE POLICY "stores_update_owner_or_admin"
  ON public.stores FOR UPDATE TO authenticated
  USING (owner_id = (SELECT auth.uid()) OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (
      owner_id = (SELECT auth.uid())
      AND status = (SELECT s.status FROM public.stores s WHERE s.id = stores.id)
      AND is_verified = (SELECT s.is_verified FROM public.stores s WHERE s.id = stores.id)
      AND is_featured = (SELECT s.is_featured FROM public.stores s WHERE s.id = stores.id)
    )
  );

DROP POLICY IF EXISTS "stores_delete_admin" ON public.stores;
CREATE POLICY "stores_delete_admin"
  ON public.stores FOR DELETE TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "store_locations_select_anon" ON public.store_locations;
CREATE POLICY "store_locations_select_anon"
  ON public.store_locations FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.stores s
      WHERE s.id = store_locations.store_id AND s.status = 'active'
    )
  );

DROP POLICY IF EXISTS "store_locations_select_auth" ON public.store_locations;
CREATE POLICY "store_locations_select_auth"
  ON public.store_locations FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.stores s
      WHERE s.id = store_locations.store_id
        AND (s.status = 'active' OR s.owner_id = (SELECT auth.uid()))
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "store_locations_manage_owner" ON public.store_locations;
CREATE POLICY "store_locations_manage_owner"
  ON public.store_locations FOR ALL TO authenticated
  USING (public.owns_store(store_id) OR public.is_admin())
  WITH CHECK (public.owns_store(store_id) OR public.is_admin());

-- -----------------------------------------------------------------------------
-- 5. Policies: categories
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "categories_select_anon" ON public.categories;
CREATE POLICY "categories_select_anon"
  ON public.categories FOR SELECT TO anon
  USING (is_active = true);

DROP POLICY IF EXISTS "categories_select_auth" ON public.categories;
CREATE POLICY "categories_select_auth"
  ON public.categories FOR SELECT TO authenticated
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "categories_admin_manage" ON public.categories;
CREATE POLICY "categories_admin_manage"
  ON public.categories FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- -----------------------------------------------------------------------------
-- 6. Policies: products, product_images, product_availability
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "products_select_anon" ON public.products;
CREATE POLICY "products_select_anon"
  ON public.products FOR SELECT TO anon
  USING (
    status = 'published'
    AND EXISTS (
      SELECT 1 FROM public.stores s
      WHERE s.id = products.store_id AND s.status = 'active'
    )
  );

DROP POLICY IF EXISTS "products_select_auth" ON public.products;
CREATE POLICY "products_select_auth"
  ON public.products FOR SELECT TO authenticated
  USING (
    (
      status = 'published'
      AND EXISTS (
        SELECT 1 FROM public.stores s
        WHERE s.id = products.store_id AND s.status = 'active'
      )
    )
    OR public.owns_store(store_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "products_manage_owner" ON public.products;
CREATE POLICY "products_manage_owner"
  ON public.products FOR ALL TO authenticated
  USING (public.owns_store(store_id) OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (
      public.owns_store(store_id)
      AND is_featured = false
    )
  );

DROP POLICY IF EXISTS "product_images_select_anon" ON public.product_images;
CREATE POLICY "product_images_select_anon"
  ON public.product_images FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.stores s ON s.id = p.store_id
      WHERE p.id = product_images.product_id
        AND p.status = 'published'
        AND s.status = 'active'
    )
  );

DROP POLICY IF EXISTS "product_images_select_auth" ON public.product_images;
CREATE POLICY "product_images_select_auth"
  ON public.product_images FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.stores s ON s.id = p.store_id
      WHERE p.id = product_images.product_id
        AND ((p.status = 'published' AND s.status = 'active') OR s.owner_id = (SELECT auth.uid()))
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "product_images_manage_owner" ON public.product_images;
CREATE POLICY "product_images_manage_owner"
  ON public.product_images FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_images.product_id
        AND (public.owns_store(p.store_id) OR public.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_images.product_id
        AND (public.owns_store(p.store_id) OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "product_availability_select_anon" ON public.product_availability;
CREATE POLICY "product_availability_select_anon"
  ON public.product_availability FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.stores s ON s.id = p.store_id
      WHERE p.id = product_availability.product_id
        AND p.status = 'published'
        AND s.status = 'active'
    )
  );

DROP POLICY IF EXISTS "product_availability_select_auth" ON public.product_availability;
CREATE POLICY "product_availability_select_auth"
  ON public.product_availability FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.stores s ON s.id = p.store_id
      WHERE p.id = product_availability.product_id
        AND ((p.status = 'published' AND s.status = 'active') OR s.owner_id = (SELECT auth.uid()))
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "product_availability_manage_owner" ON public.product_availability;
CREATE POLICY "product_availability_manage_owner"
  ON public.product_availability FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_availability.product_id
        AND (public.owns_store(p.store_id) OR public.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_availability.product_id
        AND (public.owns_store(p.store_id) OR public.is_admin())
    )
  );

-- -----------------------------------------------------------------------------
-- 7. Policies: favorites, reviews, promotions
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "favorites_manage_own" ON public.favorites;
CREATE POLICY "favorites_manage_own"
  ON public.favorites FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "reviews_select_anon" ON public.reviews;
CREATE POLICY "reviews_select_anon"
  ON public.reviews FOR SELECT TO anon
  USING (is_published = true);

DROP POLICY IF EXISTS "reviews_select_auth" ON public.reviews;
CREATE POLICY "reviews_select_auth"
  ON public.reviews FOR SELECT TO authenticated
  USING (is_published = true OR user_id = (SELECT auth.uid()) OR public.is_admin());

DROP POLICY IF EXISTS "reviews_insert_auth" ON public.reviews;
CREATE POLICY "reviews_insert_auth"
  ON public.reviews FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "reviews_update_own_or_admin" ON public.reviews;
CREATE POLICY "reviews_update_own_or_admin"
  ON public.reviews FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_admin())
  WITH CHECK (user_id = (SELECT auth.uid()) OR public.is_admin());

DROP POLICY IF EXISTS "reviews_delete_own_or_admin" ON public.reviews;
CREATE POLICY "reviews_delete_own_or_admin"
  ON public.reviews FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_admin());

DROP POLICY IF EXISTS "promotions_select_anon" ON public.promotions;
CREATE POLICY "promotions_select_anon"
  ON public.promotions FOR SELECT TO anon
  USING (
    is_active = true
    AND now() BETWEEN starts_at AND ends_at
    AND EXISTS (
      SELECT 1 FROM public.stores s
      WHERE s.id = promotions.store_id AND s.status = 'active'
    )
  );

DROP POLICY IF EXISTS "promotions_select_auth" ON public.promotions;
CREATE POLICY "promotions_select_auth"
  ON public.promotions FOR SELECT TO authenticated
  USING (
    (
      is_active = true
      AND now() BETWEEN starts_at AND ends_at
      AND EXISTS (
        SELECT 1 FROM public.stores s
        WHERE s.id = promotions.store_id AND s.status = 'active'
      )
    )
    OR public.owns_store(store_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "promotions_manage_owner" ON public.promotions;
CREATE POLICY "promotions_manage_owner"
  ON public.promotions FOR ALL TO authenticated
  USING (public.owns_store(store_id) OR public.is_admin())
  WITH CHECK (public.owns_store(store_id) OR public.is_admin());

-- -----------------------------------------------------------------------------
-- 8. Policies: Analytics (click_events, search_logs, ai_search_logs)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "click_events_insert_anon" ON public.click_events;
CREATE POLICY "click_events_insert_anon"
  ON public.click_events FOR INSERT TO anon
  WITH CHECK (user_id IS NULL);

DROP POLICY IF EXISTS "click_events_insert_auth" ON public.click_events;
CREATE POLICY "click_events_insert_auth"
  ON public.click_events FOR INSERT TO authenticated
  WITH CHECK (user_id IS NULL OR user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "click_events_select_seller_or_admin" ON public.click_events;
CREATE POLICY "click_events_select_seller_or_admin"
  ON public.click_events FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR (store_id IS NOT NULL AND public.owns_store(store_id))
  );

DROP POLICY IF EXISTS "search_logs_insert_anon" ON public.search_logs;
CREATE POLICY "search_logs_insert_anon"
  ON public.search_logs FOR INSERT TO anon
  WITH CHECK (user_id IS NULL);

DROP POLICY IF EXISTS "search_logs_insert_auth" ON public.search_logs;
CREATE POLICY "search_logs_insert_auth"
  ON public.search_logs FOR INSERT TO authenticated
  WITH CHECK (user_id IS NULL OR user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "search_logs_select_admin" ON public.search_logs;
CREATE POLICY "search_logs_select_admin"
  ON public.search_logs FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "ai_search_logs_select_own_or_admin" ON public.ai_search_logs;
CREATE POLICY "ai_search_logs_select_own_or_admin"
  ON public.ai_search_logs FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_admin());

-- Penulisan ai_search_logs dilakukan server-side (service_role) untuk audit & rate limit.

-- -----------------------------------------------------------------------------
-- 9. Policies: seller_verifications, subscriptions, reports, audit_logs, settings
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "seller_verifications_select_own_or_admin" ON public.seller_verifications;
CREATE POLICY "seller_verifications_select_own_or_admin"
  ON public.seller_verifications FOR SELECT TO authenticated
  USING (applicant_id = (SELECT auth.uid()) OR public.is_admin());

DROP POLICY IF EXISTS "seller_verifications_insert_owner" ON public.seller_verifications;
CREATE POLICY "seller_verifications_insert_owner"
  ON public.seller_verifications FOR INSERT TO authenticated
  WITH CHECK (
    applicant_id = (SELECT auth.uid())
    AND public.owns_store(store_id)
    AND status = 'pending'
    AND reviewer_id IS NULL
  );

DROP POLICY IF EXISTS "seller_verifications_admin_manage" ON public.seller_verifications;
CREATE POLICY "seller_verifications_admin_manage"
  ON public.seller_verifications FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "subscriptions_select_owner_or_admin" ON public.subscriptions;
CREATE POLICY "subscriptions_select_owner_or_admin"
  ON public.subscriptions FOR SELECT TO authenticated
  USING (public.owns_store(store_id) OR public.is_admin());

DROP POLICY IF EXISTS "subscriptions_admin_manage" ON public.subscriptions;
CREATE POLICY "subscriptions_admin_manage"
  ON public.subscriptions FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "reports_insert_auth" ON public.reports;
CREATE POLICY "reports_insert_auth"
  ON public.reports FOR INSERT TO authenticated
  WITH CHECK (reporter_id = (SELECT auth.uid()) AND status = 'open');

DROP POLICY IF EXISTS "reports_select_own_or_admin" ON public.reports;
CREATE POLICY "reports_select_own_or_admin"
  ON public.reports FOR SELECT TO authenticated
  USING (reporter_id = (SELECT auth.uid()) OR public.is_admin());

DROP POLICY IF EXISTS "reports_admin_manage" ON public.reports;
CREATE POLICY "reports_admin_manage"
  ON public.reports FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "audit_logs_select_admin" ON public.audit_logs;
CREATE POLICY "audit_logs_select_admin"
  ON public.audit_logs FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "audit_logs_insert_admin" ON public.audit_logs;
CREATE POLICY "audit_logs_insert_admin"
  ON public.audit_logs FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "platform_settings_select_public_anon" ON public.platform_settings;
CREATE POLICY "platform_settings_select_public_anon"
  ON public.platform_settings FOR SELECT TO anon
  USING (is_public = true);

DROP POLICY IF EXISTS "platform_settings_select_auth" ON public.platform_settings;
CREATE POLICY "platform_settings_select_auth"
  ON public.platform_settings FOR SELECT TO authenticated
  USING (is_public = true OR public.is_admin());

DROP POLICY IF EXISTS "platform_settings_admin_manage" ON public.platform_settings;
CREATE POLICY "platform_settings_admin_manage"
  ON public.platform_settings FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
