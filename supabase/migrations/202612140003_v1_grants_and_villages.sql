-- =============================================================================
-- Migration: 202612140003_v1_grants_and_villages.sql
-- Project  : Ghifar Store v1.0
-- Purpose  :
--   1. Memberikan table-level GRANT yang diperlukan untuk role anon & authenticated
--      (keamanan baris tetap dikontrol penuh oleh RLS pada 100% tabel).
--   2. Mengisi data seed 43 Kelurahan resmi pada 8 Kecamatan Kota Cilegon.
-- =============================================================================

-- 1. Schema & Table Grants (tetap dilindungi RLS di setiap tabel)
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Hak akses anon (hanya baca katalog publik & kirim log klik/pencarian anonim)
GRANT SELECT ON
  public.districts,
  public.villages,
  public.categories,
  public.stores,
  public.store_locations,
  public.products,
  public.product_images,
  public.product_availability,
  public.reviews,
  public.promotions,
  public.platform_settings
TO anon;

GRANT INSERT ON
  public.click_events,
  public.search_logs
TO anon;

-- Hak akses authenticated (dibatasi ketat oleh policy RLS masing-masing tabel)
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- 2. Seed Kelurahan Resmi Kota Cilegon (Idempotent)
INSERT INTO public.villages (district_id, name, slug, postal_code, is_active)
SELECT
  d.id,
  v.name,
  v.slug,
  v.postal_code,
  true
FROM (
  VALUES
    -- Kecamatan Cibeber
    ('cibeber', 'Bulakan', 'bulakan', '42426'),
    ('cibeber', 'Cibeber', 'cibeber', '42423'),
    ('cibeber', 'Cikerai', 'cikerai', '42427'),
    ('cibeber', 'Kalitimbang', 'kalitimbang', '42424'),
    ('cibeber', 'Karangasem', 'karangasem', '42425'),
    ('cibeber', 'Kedaleman', 'kedaleman', '42422'),
    -- Kecamatan Cilegon
    ('cilegon', 'Bagendung', 'bagendung', '42419'),
    ('cilegon', 'Bendungan', 'bendungan', '42417'),
    ('cilegon', 'Ciwaduk', 'ciwaduk', '42415'),
    ('cilegon', 'Ciwedus', 'ciwedus', '42418'),
    ('cilegon', 'Ketileng', 'ketileng', '42416'),
    -- Kecamatan Citangkil
    ('citangkil', 'Citangkil', 'citangkil', '42441'),
    ('citangkil', 'Deringo', 'deringo', '42444'),
    ('citangkil', 'Kebonsari', 'kebonsari', '42442'),
    ('citangkil', 'Lebakdenok', 'lebakdenok', '42442'),
    ('citangkil', 'Samangraya', 'samangraya', '42443'),
    ('citangkil', 'Tamanbaru', 'tamanbaru', '42441'),
    ('citangkil', 'Warnasari', 'warnasari', '42443'),
    -- Kecamatan Ciwandan
    ('ciwandan', 'Banjar Negara', 'banjar-negara', '42449'),
    ('ciwandan', 'Gunungsugih', 'gunungsugih', '42447'),
    ('ciwandan', 'Kepuh', 'kepuh', '42446'),
    ('ciwandan', 'Kubangsari', 'kubangsari', '42445'),
    ('ciwandan', 'Randakari', 'randakari', '42446'),
    ('ciwandan', 'Tegalratu', 'tegalratu', '42445'),
    -- Kecamatan Gerogol
    ('gerogol', 'Gerem', 'gerem', '42438'),
    ('gerogol', 'Gerogol', 'gerogol', '42436'),
    ('gerogol', 'Kotasari', 'kotasari', '42436'),
    ('gerogol', 'Rawa Arum', 'rawa-arum', '42436'),
    -- Kecamatan Jombang (Pilot)
    ('jombang', 'Gedong Dalem', 'gedong-dalem', '42413'),
    ('jombang', 'Jombang Wetan', 'jombang-wetan', '42411'),
    ('jombang', 'Masigit', 'masigit', '42414'),
    ('jombang', 'Panggung Rawi', 'panggung-rawi', '42412'),
    ('jombang', 'Sukmajaya', 'sukmajaya', '42416'),
    -- Kecamatan Pulomerak
    ('pulomerak', 'Lebak Gede', 'lebak-gede', '42439'),
    ('pulomerak', 'Mekarsari', 'mekarsari', '42438'),
    ('pulomerak', 'Suralaya', 'suralaya', '42439'),
    ('pulomerak', 'Tamansari', 'tamansari', '42438'),
    -- Kecamatan Purwakarta
    ('purwakarta', 'Kebondalem', 'kebondalem', '42433'),
    ('purwakarta', 'Kotabumi', 'kotabumi', '42434'),
    ('purwakarta', 'Pabean', 'pabean', '42437'),
    ('purwakarta', 'Purwakarta', 'purwakarta', '42437'),
    ('purwakarta', 'Ramanuju', 'ramanuju', '42431'),
    ('purwakarta', 'Tegal Bunder', 'tegal-bunder', '42437')
) AS v(district_slug, name, slug, postal_code)
JOIN public.districts d
  ON d.city_slug = 'cilegon'
 AND d.slug = v.district_slug
ON CONFLICT (district_id, slug) DO UPDATE
SET
  name        = EXCLUDED.name,
  postal_code = EXCLUDED.postal_code,
  is_active   = true,
  updated_at  = now();
