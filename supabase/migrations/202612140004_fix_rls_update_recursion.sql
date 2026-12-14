-- =============================================================================
-- Migration: 202612140004_fix_rls_update_recursion.sql
-- Project  : Ghifar Store v1.0
-- Purpose  :
--   1. Memperbaiki error "infinite recursion detected in policy for relation
--      stores / users" dengan memindahkan proteksi kolom sensitif dari
--      self-subquery RLS ke BEFORE UPDATE trigger.
--   2. Menambahkan GRANT untuk service_role pada seluruh tabel & sequence.
-- =============================================================================

-- 1. Grant penuh untuk service_role (khusus operasi server-side)
GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- 2. Trigger proteksi kolom sensitif pada public.stores (non-admin dilarang ubah)
CREATE OR REPLACE FUNCTION public.guard_store_protected_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Izinkan jika dijalankan dari SQL Editor / service_role (auth.uid() IS NULL) atau Admin
  IF (SELECT auth.uid()) IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status
     OR NEW.is_verified IS DISTINCT FROM OLD.is_verified
     OR NEW.is_featured IS DISTINCT FROM OLD.is_featured
     OR NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
    RAISE EXCEPTION 'Hanya admin yang dapat mengubah status, verifikasi, atau kepemilikan toko.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_store_protected_fields ON public.stores;
CREATE TRIGGER trg_guard_store_protected_fields
  BEFORE UPDATE ON public.stores
  FOR EACH ROW EXECUTE FUNCTION public.guard_store_protected_fields();

-- 3. Policy UPDATE public.stores tanpa self-subquery (bebas rekursi)
DROP POLICY IF EXISTS "stores_update_owner_or_admin" ON public.stores;
CREATE POLICY "stores_update_owner_or_admin"
  ON public.stores FOR UPDATE TO authenticated
  USING (owner_id = (SELECT auth.uid()) OR public.is_admin())
  WITH CHECK (owner_id = (SELECT auth.uid()) OR public.is_admin());

-- 4. Trigger proteksi kolom sensitif pada public.users (non-admin dilarang ubah role/is_active)
CREATE OR REPLACE FUNCTION public.guard_user_protected_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF (SELECT auth.uid()) IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role
     OR NEW.is_active IS DISTINCT FROM OLD.is_active THEN
    RAISE EXCEPTION 'Hanya admin yang dapat mengubah role atau status aktif akun.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_user_protected_fields ON public.users;
CREATE TRIGGER trg_guard_user_protected_fields
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.guard_user_protected_fields();

-- 5. Policy UPDATE public.users tanpa self-subquery (bebas rekursi)
DROP POLICY IF EXISTS "users_update_own_safe" ON public.users;
CREATE POLICY "users_update_own_safe"
  ON public.users FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()) OR public.is_admin())
  WITH CHECK (id = (SELECT auth.uid()) OR public.is_admin());
