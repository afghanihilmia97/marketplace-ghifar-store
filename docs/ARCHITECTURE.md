# Arsitektur Sistem - Ghifar Store v1.0

## 1. Stack Teknologi
- **Framework**: Next.js 15 (App Router, Server Components, Server Actions, Route Handlers)
- **Bahasa**: TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`)
- **Styling**: Tailwind CSS (Mobile-first, Emerald Green + Putih + Charcoal)
- **Database & Backend**: Supabase PostgreSQL 15+, PostGIS (pencarian radius geografis), PostgreSQL Full Text Search (`tsvector` + GIN index), Supabase Auth, Supabase Storage
- **Peta**: Leaflet + OpenStreetMap (ditambahkan pada Tahap 6)
- **AI Provider**: Server-side abstraction layer di `src/features/ai-assistant/` (tidak pernah mengekspos API key ke browser, fallback otomatis ke FTS database)
- **Observability & SEO**: Google Analytics 4, Google Search Console, Dynamic XML Sitemap, JSON-LD Structured Data
- **Deployment**: Vercel

## 2. Arsitektur Keamanan Berlapis
1. **Database Layer (RLS)**: Row Level Security aktif pada 100% tabel `public`. Helper `public.is_admin()` dan `public.owns_store(uuid)` memakai `SECURITY DEFINER` dengan `SET search_path = public, pg_temp`. Semua policy memisahkan `TO anon` dan `TO authenticated` secara eksplisit serta membungkus `auth.uid()` dalam `(SELECT auth.uid())`.
2. **Server Authorization**: Setiap mutasi seller/admin memvalidasi sesi Supabase SSR (`src/lib/supabase/server.ts`) dan role pengguna di server, bukan mengandalkan klaim client.
3. **Validasi & Sanitasi**: Semua payload masuk (form, query string, API route, upload file) divalidasi dengan Zod.
4. **Isolation of Secrets**: `SUPABASE_SERVICE_ROLE_KEY` dan `AI_API_KEY` dibatasi hanya pada modul `server-only` (`src/lib/env.ts`, `src/lib/supabase/admin.ts`).
5. **Auditability**: Aksi sensitif admin/moderasi dicatat di `public.audit_logs`.

## 3. Arsitektur Lokasi & Pencarian (PostGIS + FTS)
- Tabel `public.store_locations` menyimpan `latitude`, `longitude`, dan kolom `geom geography(Point, 4326)` yang disinkronkan otomatis lewat trigger `trg_store_locations_sync_geom` serta diindeks dengan `GIST`.
- Fungsi RPC `public.nearby_stores(p_lat, p_lng, p_radius_meters, p_limit)` menghitung jarak akurat dalam meter menggunakan `ST_DWithin` dan `ST_Distance`.
- Tabel `public.products` memiliki kolom `search_vector tsvector` (gabungan `title`, `short_description`, `description`) dengan index `GIN` untuk pencarian teks cepat dan fallback AI Shopping Assistant.

## 4. Struktur Folder Modular
```text
src/
├── app/
│   ├── (public)/          # Beranda, katalog, produk, toko, lokasi SEO, AI Assistant
│   ├── (auth)/            # Login, registrasi, callback auth (Tahap 3)
│   ├── (seller)/          # Dashboard seller & onboarding toko (Tahap 3)
│   ├── (admin)/           # Dashboard admin, moderasi, wilayah, SEO, AI config (Tahap 4)
│   └── api/
│       └── health/        # Endpoint verifikasi kesehatan aplikasi & konfigurasi env
├── components/
│   ├── layout/            # Header, footer, navigation shells
│   └── ui/                # Komponen UI reusable (state panels, badges, buttons)
├── features/
│   ├── admin/             # Logika & modul dashboard admin
│   ├── ai-assistant/      # Server-side AI abstraction, intent parser, fallback
│   ├── analytics/         # Tracking click_events, search_logs, metrik
│   ├── auth/              # Session guards & role helpers
│   ├── catalog/           # Query & komponen katalog, produk, kategori
│   ├── favorites/         # Produk favorit pengguna
│   ├── locations/         # Multi-kota, kecamatan, kelurahan & selector lokasi
│   ├── near-you/          # PostGIS radius search & komponen peta Leaflet
│   ├── promotions/        # Promo lokal toko
│   ├── reports/           # Laporan penyalahgunaan
│   ├── reviews/           # Ulasan produk & toko
│   ├── seller/            # CRUD produk, stok, verifikasi seller
│   ├── seo/               # Metadata, JSON-LD, sitemap, redirect manager
│   └── stores/            # Profil toko & WhatsApp Direct
├── lib/
│   ├── env.ts             # Validasi Zod env public & server-only
│   ├── supabase/          # client.ts, server.ts, middleware.ts, admin.ts
│   └── utils.ts           # Format IDR, normalisasi WhatsApp, helper umum
├── types/
│   └── database.ts        # Tipe TypeScript sinkron dengan skema PostgreSQL v1.0
└── middleware.ts          # Refresh sesi Supabase SSR secara aman
```
