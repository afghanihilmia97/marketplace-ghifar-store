# Ghifar Store v1.0

**Belanja Dekat, Temukan Toko Sekitar**

Hyperlocal Commerce Discovery Marketplace Indonesia dibangun dengan **Next.js 15 App Router**, **TypeScript (strict)**, **Tailwind CSS**, **Supabase (PostgreSQL + PostGIS + FTS + Auth + RLS)**, dan **Leaflet / OpenStreetMap**.

## Fitur Lengkap (Tahap 1 sampai 8)
- **Marketplace Publik**: Beranda, Katalog & filter wilayah/kategori/harga, Detail Produk, Profil Toko, dan WhatsApp Direct.
- **Autentikasi & Seller Dashboard**: Daftar/Masuk (`/masuk`, `/daftar`), onboarding profil toko, reverse geocoding alamat, jam operasional, pengajuan verifikasi, CRUD produk, dan konfirmasi stok harian (`/seller`).
- **Admin Dashboard & Moderasi**: Aktivasi & verifikasi toko, moderasi produk, manajemen wilayah/kecamatan pilot, kategori, laporan penyalahgunaan, serta audit log (`/admin`).
- **Local SEO & Analytics**: Dynamic `/sitemap.xml`, `/robots.txt`, JSON-LD (`Organization`, `WebSite`, `Product`, `LocalBusiness`, `BreadcrumbList`), halaman wilayah `/lokasi/[city]/[district]`, tracking `click_events` nyata, serta dukungan GA4 & Google Search Console.
- **Ghifar Near You**: Pencarian toko terdekat berbasis PostGIS (`nearby_stores`) dan peta interaktif OpenStreetMap di `/dekat-saya` (GPS opsional, bisa pilih kecamatan manual).
- **AI Shopping Assistant**: Pencarian bahasa alami Indonesia berbasis katalog database nyata di `/asisten`, lengkap dengan fallback deterministik, rate limit harian, dan pencatatan `ai_search_logs`.
- **Keamanan & Kesiapan Produksi**: RLS di 100% tabel, trigger proteksi kolom sensitif, HTTP security headers di `next.config.ts`, automated unit tests, dan konfigurasi region Singapura (`sin1`) di `vercel.json`.

## Setup Lokal
1. Salin template env:
   ```bash
   cp .env.example .env.local
   ```
2. Jalankan migrasi & seed SQL di Supabase SQL Editor secara berurutan:
   - `supabase/migrations/202612140001_v1_initial_schema.sql`
   - `supabase/migrations/202612140002_v1_rls_policies.sql`
   - `supabase/seed/001_initial_categories_and_cilegon.sql`
   - `supabase/migrations/202612140003_v1_grants_and_villages.sql`
   - `supabase/migrations/202612140004_fix_rls_update_recursion.sql`
3. Verifikasi lokal:
   ```bash
   npm install
   npm run test
   npm run typecheck
   npm run lint
   npm run build
   npm run dev
   ```

## Deploy ke Vercel
1. Push repositori `ghifar-store` ke GitHub atau jalankan `vercel` CLI.
2. Tambahkan seluruh environment variables dari `.env.example` di **Vercel Project Settings -> Environment Variables** (`NEXT_PUBLIC_APP_URL` diarahkan ke domain produksi).
3. Tambahkan domain produksi ke **Supabase Dashboard -> Authentication -> URL Configuration** (`Site URL` dan `Redirect URLs` -> `https://domain-anda.com/auth/callback`).
