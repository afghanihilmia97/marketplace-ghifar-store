# Product Requirements Document (PRD) - Ghifar Store v1.0

## 1. Identitas Produk & Visi
- **Nama Brand**: Ghifar Store
- **Tagline**: *Belanja Dekat, Temukan Toko Sekitar*
- **Kategori Produk**: Hyperlocal Commerce Discovery Marketplace Indonesia
- **Identitas Visual**: Emerald Green (`#059669` / `#065F46`), Putih (`#FFFFFF`), dan Charcoal (`#1F2937` / `#111827`)
- **Lokalisasi**: Bahasa Indonesia (`id-ID`), Mata Uang Rupiah (`IDR` / `bigint`), Zona Waktu `Asia/Jakarta`
- **Wilayah Pilot**: Kota Cilegon (kecamatan pilot dipilih secara dinamis oleh Admin melalui konfigurasi platform). Arsitektur wajib mendukung multi-kecamatan dan multi-kota sejak hari pertama.

## 2. Strategi Produk Inti
1. **Ghifar Near You**: Pencarian toko dan produk berdasarkan kota, kecamatan, kelurahan, radius jarak (PostGIS), kategori, rentang harga, dan status buka toko. Pengguna bebas memilih lokasi secara manual atau memberi izin lokasi perangkat (GPS tidak wajib).
2. **Local SEO Engine**: Setiap toko, produk, kategori, kecamatan, dan kota memiliki halaman SEO dinamis (`generateMetadata`, SSR/ISR, canonical, dynamic XML sitemap, `robots.txt`, Open Graph, Twitter Cards, JSON-LD `Product`, `Organization`, `WebSite`, `BreadcrumbList`, dan `LocalBusiness` bila memenuhi syarat). Halaman kosong, duplikat, thin content, dan doorway pages dilarang diindeks.
3. **AI Shopping Assistant**: Memahami kueri bahasa alami Indonesia, mengekstrak intent (kategori, produk, harga maksimal, lokasi, radius), lalu mencari ke database katalog nyata. Wajib menyertakan sumber data dan waktu pembaruan stok (`last_confirmed_at`). Dilarang mengarang produk, harga, rating, jarak, stok, atau toko. Jika API AI tidak tersedia, otomatis fallback ke pencarian katalog standar. Dilengkapi rate limiting dan proteksi biaya.
4. **WhatsApp Direct**: Seluruh transaksi MVP berlangsung langsung antara pembeli dan penjual melalui WhatsApp. **Tidak ada** keranjang checkout, escrow, wallet, atau payment processing pada MVP.
5. **Free Launch & Kesiapan Monetisasi**: Seluruh seller gratis saat peluncuran tanpa komisi transaksi. Tabel `subscriptions` dan flag `is_featured` disiapkan untuk monetisasi masa depan, namun penagihan (`billing_enabled`) wajib nonaktif secara default sampai disetujui Admin.

## 3. Peran Pengguna & Hak Akses
- **Customer**: Menjelajahi beranda, katalog, pencarian, filter lokasi/radius/harga/toko buka, detail produk, profil toko, peta lokasi, favorit, ulasan, promo lokal, WhatsApp Direct, dan AI Shopping Assistant.
- **Seller**: Registrasi, onboarding toko, pengajuan verifikasi (`seller_verifications`), CRUD produk & foto, kelola harga, stok & status ketersediaan (`product_availability`), alamat & koordinat, jam operasional, nomor WhatsApp, statistik kunjungan & klik WhatsApp, serta profil SEO toko.
- **Admin**: Dashboard analitik & moderasi, verifikasi seller, moderasi produk, manajemen toko/kategori/pengguna/wilayah (`districts`, `villages`), promosi, laporan penyalahgunaan (`reports`), konfigurasi SEO & redirect, pengaturan AI & kuota, manajemen membership (`subscriptions`), audit log (`audit_logs`), dan pengaturan platform (`platform_settings`).

## 4. Metrik & Analitik Jujur
- Melacak `product_view`, `store_view`, `whatsapp_click`, `map_direction_click`, pencarian populer, kategori populer, dan pencarian tanpa hasil (`result_count = 0`).
- **Aturan Integritas Analitik**: Klik WhatsApp wajib dibedakan dari transaksi selesai. Sistem tidak pernah mengklaim mengetahui transaksi selesai tanpa konfirmasi eksplisit.

## 5. Non-Goals MVP (Guardrails)
- Tidak membangun checkout, payment gateway, escrow, atau dompet digital.
- Tidak mengaktifkan penagihan seller saat peluncuran.
- Tidak menggunakan data dummy sebagai pengganti integrasi database nyata.
- Tidak mengekspos API key AI atau `SUPABASE_SERVICE_ROLE_KEY` ke browser.

## 6. Urutan Implementasi 8 Tahap
| Tahap | Ruang Lingkup | Status |
|---|---|---|
| **Tahap 1** | Audit environment, PRD, arsitektur, struktur folder, database, migrations, PostGIS, FTS & RLS | Selesai |
| **Tahap 2** | Design system (Emerald/White/Charcoal), homepage, katalog, pencarian, detail produk & profil toko | Selesai |
| **Tahap 3** | Authentication & Seller Dashboard | Selesai |
| **Tahap 4** | Admin Dashboard & Moderasi | Selesai |
| **Tahap 5** | Local SEO, sitemap, JSON-LD schema, analytics & integrasi Google (GA4 + GSC) | Selesai |
| **Tahap 6** | Ghifar Near You, PostGIS radius search & peta Leaflet/OpenStreetMap | Selesai |
| **Tahap 7** | AI Shopping Assistant (server-side abstraction, fallback, rate limiting) | Selesai |
| **Tahap 8** | Security audit, automated tests, performance, SEO validation & deployment Vercel | Selesai |
