# Desain Database - Ghifar Store v1.0 (Hyperlocal Discovery)

Dokumen ini merangkum skema PostgreSQL (Supabase + PostGIS + Full Text Search) untuk **Ghifar Store v1.0** yang diimplementasikan pada:
- `supabase/migrations/202612140001_v1_initial_schema.sql`
- `supabase/migrations/202612140002_v1_rls_policies.sql`
- `supabase/seed/001_initial_categories_and_cilegon.sql`

## Prinsip Desain
1. **Hyperlocal Multi-Kota & Multi-Kecamatan**: Tabel `districts` (menyimpan `city_name`, `city_slug`, `province_name`, `is_pilot`) dan `villages` mendukung pilot Kota Cilegon sekaligus ekspansi ke kota lain tanpa perubahan skema.
2. **Tanpa Payment/Checkout pada MVP**: Transaksi berlangsung langsung via WhatsApp (`stores.whatsapp_number`), sementara `click_events` memisahkan `whatsapp_click` dari transaksi selesai.
3. **PostGIS Radius Search**: `store_locations.geom` bertipe `geography(Point, 4326)` dengan trigger sinkronisasi otomatis dan index `GIST`, didukung fungsi RPC `public.nearby_stores(...)`.
4. **PostgreSQL Full Text Search**: `products.search_vector` (`tsvector`) dengan index `GIN` untuk pencarian katalog cepat dan fallback AI Shopping Assistant.
5. **Keuangan Presisi Penuh & Timestamp UTC**: Semua nominal memakai `bigint` (`*_idr`), seluruh waktu memakai `timestamptz` dengan trigger `public.set_updated_at()`.
6. **Hardened RLS**: Seluruh 20 tabel mengaktifkan Row Level Security dengan pemisahan eksplisit `TO anon` dan `TO authenticated`, `(SELECT auth.uid())`, serta `SECURITY DEFINER` helper `is_admin()` dan `owns_store(uuid)`.

## Daftar 20 Tabel Skema v1.0
| No | Tabel | Peran Utama |
|---|---|---|
| 1 | `users` | Profil pengguna (`customer`, `seller`, `admin`), 1:1 dengan `auth.users` |
| 2 | `districts` | Kecamatan per kota (pilot Kota Cilegon + multi-kota) |
| 3 | `villages` | Kelurahan/desa di dalam kecamatan |
| 4 | `stores` | Profil toko, WhatsApp, jam operasional, status verifikasi, SEO |
| 5 | `store_locations` | Alamat, relasi wilayah, koordinat & PostGIS `geom` (`GIST`) |
| 6 | `categories` | Kategori hierarkis (`parent_id`) + metadata SEO |
| 7 | `products` | Katalog produk, harga IDR, status moderasi, `search_vector` (`GIN`) |
| 8 | `product_images` | Galeri foto produk & alt text SEO |
| 9 | `product_availability` | Stok, status ketersediaan & `last_confirmed_at` untuk AI Assistant |
| 10 | `favorites` | Daftar produk favorit pengguna |
| 11 | `reviews` | Ulasan pembeli pada produk dan toko |
| 12 | `promotions` | Promo lokal dari toko |
| 13 | `click_events` | Analitik `product_view`, `store_view`, `whatsapp_click`, `map_direction_click` |
| 14 | `search_logs` | Log pencarian katalog termasuk pencarian tanpa hasil |
| 15 | `ai_search_logs` | Log AI Shopping Assistant, intent, produk nyata, fallback & latency |
| 16 | `seller_verifications` | Pengajuan & hasil verifikasi seller oleh admin |
| 17 | `subscriptions` | Kesiapan membership & featured listing (`billing_enabled = false` saat launch) |
| 18 | `reports` | Laporan penyalahgunaan toko/produk/ulasan/pengguna |
| 19 | `audit_logs` | Jejak audit aksi sensitif admin & sistem |
| 20 | `platform_settings` | Konfigurasi admin: wilayah pilot, toggle billing, kuota AI, pengaturan SEO |

## Urutan Eksekusi di Supabase SQL Editor / CLI
1. Jalankan `supabase/migrations/202612140001_v1_initial_schema.sql`
2. Jalankan `supabase/migrations/202612140002_v1_rls_policies.sql`
3. Jalankan `supabase/seed/001_initial_categories_and_cilegon.sql`
