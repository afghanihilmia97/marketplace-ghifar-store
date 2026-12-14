-- =============================================================================
-- Seed: 001_initial_categories_and_cilegon.sql
-- Project: Ghifar Store v1.0 (Kategori Hyperlocal, Wilayah Kota Cilegon & Config)
-- Notes: Idempotent (aman dijalankan berulang kali dengan ON CONFLICT)
-- =============================================================================

-- 1. Kategori Utama Hyperlocal Marketplace (8 Kategori)
INSERT INTO public.categories (name, slug, description, icon, sort_order, is_active, seo_title, seo_description)
VALUES
  (
    'Kuliner & Makanan',
    'kuliner-makanan',
    'Makanan siap santap, jajanan lokal, katering, kue rumahan, dan minuman segar sekitar Anda.',
    'utensils',
    10,
    true,
    'Kuliner & Makanan Sekitar | Ghifar Store',
    'Temukan kuliner, jajanan, dan katering terdekat langsung dari toko lokal.'
  ),
  (
    'Sembako & Kebutuhan Harian',
    'sembako-kebutuhan-harian',
    'Beras, minyak goreng, gula, bahan dapur, dan kebutuhan pokok dari warung serta agen terdekat.',
    'shopping-basket',
    20,
    true,
    'Sembako & Kebutuhan Harian Terdekat | Ghifar Store',
    'Cari kebutuhan harian dan sembako dari toko sekitar lokasi Anda.'
  ),
  (
    'Fashion & Busana',
    'fashion-busana',
    'Pakaian muslim, busana harian, sepatu, tas, dan aksesoris dari butik serta toko lokal.',
    'shirt',
    30,
    true,
    'Fashion & Busana Lokal | Ghifar Store',
    'Belanja busana harian, pakaian muslim, dan aksesoris dari toko terdekat.'
  ),
  (
    'Elektronik & Gadget',
    'elektronik-gadget',
    'Ponsel, aksesoris gadget, perlengkapan komputer, dan elektronik rumah tangga.',
    'smartphone',
    40,
    true,
    'Elektronik & Gadget Terdekat | Ghifar Store',
    'Temukan toko elektronik dan aksesoris gadget di sekitar kecamatan Anda.'
  ),
  (
    'Kesehatan & Kecantikan',
    'kesehatan-kecantikan',
    'Produk perawatan kulit, herbal, suplemen, dan perlengkapan kebersihan diri.',
    'heart-pulse',
    50,
    true,
    'Kesehatan & Kecantikan | Ghifar Store',
    'Produk perawatan diri dan kesehatan dari toko terpercaya di sekitar Anda.'
  ),
  (
    'Rumah Tangga & Perabot',
    'rumah-tangga-perabot',
    'Peralatan dapur, dekorasi rumah, perlengkapan kebersihan, dan furnitur lokal.',
    'home',
    60,
    true,
    'Rumah Tangga & Perabot Lokal | Ghifar Store',
    'Perlengkapan rumah tangga dan perabot dari toko di dekat rumah Anda.'
  ),
  (
    'Jasa Lokal & Servis',
    'jasa-lokal-servis',
    'Servis AC, servis elektronik, laundry, percetakan, fotografi, dan jasa tukang lokal.',
    'wrench',
    70,
    true,
    'Jasa Lokal & Servis Terdekat | Ghifar Store',
    'Hubungi penyedia jasa lokal dan servis terdekat langsung via WhatsApp.'
  ),
  (
    'Produk Digital & Kreatif',
    'produk-digital-kreatif',
    'Desain grafis, undangan digital, template bisnis, dan layanan kreatif lokal.',
    'layers',
    80,
    true,
    'Produk Digital & Kreatif | Ghifar Store',
    'Temukan produk digital dan jasa kreatif dari kreator lokal.'
  )
ON CONFLICT (slug) DO UPDATE
SET
  name            = EXCLUDED.name,
  description     = EXCLUDED.description,
  icon            = EXCLUDED.icon,
  sort_order      = EXCLUDED.sort_order,
  is_active       = EXCLUDED.is_active,
  seo_title       = EXCLUDED.seo_title,
  seo_description = EXCLUDED.seo_description,
  updated_at      = now();

-- 2. Sub-Kategori Awal (8 Sub-Kategori)
INSERT INTO public.categories (parent_id, name, slug, description, icon, sort_order, is_active)
SELECT
  parent.id,
  sub.name,
  sub.slug,
  sub.description,
  sub.icon,
  sub.sort_order,
  true
FROM (
  VALUES
    ('kuliner-makanan', 'Makanan Siap Saji', 'makanan-siap-saji', 'Nasi kotak, lauk pauk, dan hidangan hangat siap pesan.', 'soup', 11),
    ('kuliner-makanan', 'Kue & Jajanan Pasar', 'kue-jajanan-pasar', 'Kue basah, roti rumahan, dan snack box acara.', 'cake', 12),
    ('sembako-kebutuhan-harian', 'Beras & Bahan Pokok', 'beras-bahan-pokok', 'Beras, minyak, telur, gula, dan kebutuhan dapur utama.', 'wheat', 21),
    ('fashion-busana', 'Busana Muslim', 'busana-muslim', 'Gamis, koko, hijab, dan perlengkapan ibadah.', 'sparkles', 31),
    ('elektronik-gadget', 'Aksesoris HP & Laptop', 'aksesoris-hp-laptop', 'Charger, kabel data, casing, dan periferal kerja.', 'cable', 41),
    ('jasa-lokal-servis', 'Servis AC & Elektronik', 'servis-ac-elektronik', 'Perawatan AC, kulkas, mesin cuci, dan perangkat rumah.', 'fan', 71),
    ('jasa-lokal-servis', 'Laundry & Kebersihan', 'laundry-kebersihan', 'Laundry kiloan, cuci sepatu, dan kebersihan rumah.', 'droplets', 72),
    ('produk-digital-kreatif', 'Desain & Percetakan', 'desain-percetakan', 'Desain kemasan UMKM, spanduk, dan undangan digital.', 'palette', 81)
) AS sub(parent_slug, name, slug, description, icon, sort_order)
JOIN public.categories parent ON parent.slug = sub.parent_slug
ON CONFLICT (slug) DO UPDATE
SET
  parent_id   = EXCLUDED.parent_id,
  name        = EXCLUDED.name,
  description = EXCLUDED.description,
  icon        = EXCLUDED.icon,
  sort_order  = EXCLUDED.sort_order,
  is_active   = EXCLUDED.is_active,
  updated_at  = now();

-- 3. Wilayah Pilot: 8 Kecamatan Kota Cilegon (Admin dapat memilih kecamatan pilot)
INSERT INTO public.districts (
  city_name,
  city_slug,
  province_name,
  name,
  slug,
  is_pilot,
  is_active,
  center_lat,
  center_lng,
  seo_title,
  seo_description
)
VALUES
  ('Kota Cilegon', 'cilegon', 'Banten', 'Cibeber', 'cibeber', false, true, -6.0289, 106.0642, 'Toko & Produk di Cibeber, Cilegon | Ghifar Store', 'Temukan toko dan produk lokal di Kecamatan Cibeber, Kota Cilegon.'),
  ('Kota Cilegon', 'cilegon', 'Banten', 'Cilegon', 'cilegon', false, true, -6.0174, 106.0538, 'Toko & Produk di Kecamatan Cilegon | Ghifar Store', 'Temukan toko dan produk lokal di Kecamatan Cilegon, Kota Cilegon.'),
  ('Kota Cilegon', 'cilegon', 'Banten', 'Citangkil', 'citangkil', false, true, -6.0049, 106.0211, 'Toko & Produk di Citangkil, Cilegon | Ghifar Store', 'Temukan toko dan produk lokal di Kecamatan Citangkil, Kota Cilegon.'),
  ('Kota Cilegon', 'cilegon', 'Banten', 'Ciwandan', 'ciwandan', false, true, -6.0231, 105.9839, 'Toko & Produk di Ciwandan, Cilegon | Ghifar Store', 'Temukan toko dan produk lokal di Kecamatan Ciwandan, Kota Cilegon.'),
  ('Kota Cilegon', 'cilegon', 'Banten', 'Gerogol', 'gerogol', false, true, -5.9781, 106.0135, 'Toko & Produk di Gerogol, Cilegon | Ghifar Store', 'Temukan toko dan produk lokal di Kecamatan Gerogol, Kota Cilegon.'),
  ('Kota Cilegon', 'cilegon', 'Banten', 'Jombang', 'jombang', true, true, -6.0112, 106.0485, 'Toko & Produk di Jombang, Cilegon | Ghifar Store', 'Temukan toko dan produk lokal di Kecamatan Jombang, Kota Cilegon.'),
  ('Kota Cilegon', 'cilegon', 'Banten', 'Pulomerak', 'pulomerak', false, true, -5.9333, 106.0019, 'Toko & Produk di Pulomerak, Cilegon | Ghifar Store', 'Temukan toko dan produk lokal di Kecamatan Pulomerak, Kota Cilegon.'),
  ('Kota Cilegon', 'cilegon', 'Banten', 'Purwakarta', 'purwakarta', false, true, -5.9958, 106.0422, 'Toko & Produk di Purwakarta, Cilegon | Ghifar Store', 'Temukan toko dan produk lokal di Kecamatan Purwakarta, Kota Cilegon.')
ON CONFLICT (city_slug, slug) DO UPDATE
SET
  city_name       = EXCLUDED.city_name,
  province_name   = EXCLUDED.province_name,
  name            = EXCLUDED.name,
  center_lat      = EXCLUDED.center_lat,
  center_lng      = EXCLUDED.center_lng,
  seo_title       = EXCLUDED.seo_title,
  seo_description = EXCLUDED.seo_description,
  updated_at      = now();

-- 4. Platform Settings Default (Konfigurasi Admin)
INSERT INTO public.platform_settings (key, value, description, is_public)
VALUES
  (
    'pilot_region',
    '{"city_name": "Kota Cilegon", "city_slug": "cilegon", "timezone": "Asia/Jakarta"}'::jsonb,
    'Konfigurasi wilayah pilot default yang dapat diubah admin.',
    true
  ),
  (
    'monetization',
    '{"billing_enabled": false, "free_launch": true, "commission_percent": 0}'::jsonb,
    'Status monetisasi seller: gratis saat peluncuran sampai disetujui admin.',
    true
  ),
  (
    'ai_assistant',
    '{"enabled": true, "daily_limit_per_user": 20, "fallback_to_fts": true}'::jsonb,
    'Pengaturan AI Shopping Assistant dan proteksi kuota.',
    false
  ),
  (
    'seo_config',
    '{"brand_name": "Ghifar Store", "tagline": "Belanja Dekat, Temukan Toko Sekitar", "allow_indexing": true}'::jsonb,
    'Konfigurasi SEO global platform.',
    true
  )
ON CONFLICT (key) DO UPDATE
SET
  value       = EXCLUDED.value,
  description = EXCLUDED.description,
  is_public   = EXCLUDED.is_public,
  updated_at  = now();
