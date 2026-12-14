-- =============================================================================
-- Migration: 202612140005_v1_1_storage_and_fulfillment.sql
-- Project  : Ghifar Store v1.1
-- Purpose  :
--   1. Menambahkan kolom opsi layanan toko (ambil di toko, antar lokal, COD).
--   2. Membuat bucket Supabase Storage "media" (public read, authenticated upload
--      ke folder milik user sendiri).
-- =============================================================================

-- 1. Opsi Layanan Lokal pada tabel stores
ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS fulfillment_options text[] NOT NULL DEFAULT ARRAY['pickup']::text[];

-- 2. Bucket Storage publik untuk foto produk, logo, dan banner toko
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'media',
  'media',
  true,
  3145728,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = true,
  file_size_limit = 3145728,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

-- 3. Policy Storage: semua orang boleh melihat gambar publik di bucket media
DROP POLICY IF EXISTS "media_public_read" ON storage.objects;
CREATE POLICY "media_public_read"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'media');

-- 4. Policy Storage: pengguna login boleh upload/hapus di folder miliknya sendiri (<user_id>/...)
DROP POLICY IF EXISTS "media_auth_insert_own" ON storage.objects;
CREATE POLICY "media_auth_insert_own"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "media_auth_update_own" ON storage.objects;
CREATE POLICY "media_auth_update_own"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "media_auth_delete_own" ON storage.objects;
CREATE POLICY "media_auth_delete_own"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );
