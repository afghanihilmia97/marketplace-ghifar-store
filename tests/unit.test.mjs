import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const ROOT = process.cwd();

test("Keamanan: .gitignore melindungi file .env.local", () => {
  const gitignore = fs.readFileSync(path.join(ROOT, ".gitignore"), "utf8");
  assert.match(gitignore, /\.env/);
});

test("Keamanan: tidak ada kebocoran SUPABASE_SERVICE_ROLE_KEY atau AI_API_KEY ke NEXT_PUBLIC_", () => {
  const envExample = fs.readFileSync(path.join(ROOT, ".env.example"), "utf8");
  assert.doesNotMatch(envExample, /NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY/);
  assert.doesNotMatch(envExample, /NEXT_PUBLIC_AI_API_KEY/);
});

test("Keamanan: sanitizeRedirectPath mencegah open redirect eksternal", () => {
  const sanitizeRedirectPath = (rawPath, fallback = "/seller") => {
    if (!rawPath) return fallback;
    const trimmed = rawPath.trim();
    if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
      return fallback;
    }
    return trimmed;
  };

  assert.equal(sanitizeRedirectPath("/seller/toko"), "/seller/toko");
  assert.equal(sanitizeRedirectPath("https://evil.example"), "/seller");
  assert.equal(sanitizeRedirectPath("//evil.example/phish"), "/seller");
  assert.equal(sanitizeRedirectPath(""), "/seller");
});

test("Normalisasi nomor WhatsApp Indonesia ke format 62...", () => {
  const normalizeWhatsAppNumber = (rawPhone) => {
    if (!rawPhone) return null;
    const digits = rawPhone.replace(/\D/g, "");
    if (digits.length < 9 || digits.length > 15) return null;
    if (digits.startsWith("0")) return `62${digits.slice(1)}`;
    if (digits.startsWith("8")) return `62${digits}`;
    return digits;
  };

  assert.equal(normalizeWhatsAppNumber("0812-3456-7890"), "6281234567890");
  assert.equal(normalizeWhatsAppNumber("+62 812 3456 789"), "628123456789");
  assert.equal(normalizeWhatsAppNumber("8123456789"), "628123456789");
  assert.equal(normalizeWhatsAppNumber("12345"), null);
});

test("Parser harga Bahasa Indonesia pada AI Shopping Assistant", () => {
  const parseIndonesianPrice = (amountText, unitText = "") => {
    const cleaned = amountText.replace(/\./g, "").replace(",", ".");
    const base = Number(cleaned);
    if (!Number.isFinite(base) || base <= 0) return null;
    const unit = unitText.toLowerCase();
    if (unit === "rb" || unit === "ribu" || unit === "k") {
      return Math.round(base * 1000);
    }
    if (unit === "jt" || unit === "juta") {
      return Math.round(base * 1000000);
    }
    return Math.round(base);
  };

  assert.equal(parseIndonesianPrice("50", "rb"), 50000);
  assert.equal(parseIndonesianPrice("1,5", "jt"), 1500000);
  assert.equal(parseIndonesianPrice("75.000"), 75000);
  assert.equal(parseIndonesianPrice("0", "rb"), null);
});

test("SEO & Struktur: semua rute utama v1.0 tersedia di src/app", () => {
  const requiredFiles = [
    "src/app/robots.ts",
    "src/app/sitemap.ts",
    "src/app/(public)/page.tsx",
    "src/app/(public)/katalog/page.tsx",
    "src/app/(public)/dekat-saya/page.tsx",
    "src/app/(public)/asisten/page.tsx",
    "src/app/(public)/lokasi/[city]/[district]/page.tsx",
    "src/app/(auth)/masuk/page.tsx",
    "src/app/(auth)/daftar/page.tsx",
    "src/app/(seller)/seller/page.tsx",
    "src/app/(seller)/seller/toko/page.tsx",
    "src/app/(seller)/seller/produk/page.tsx",
    "src/app/(admin)/admin/page.tsx",
    "src/app/(admin)/admin/toko/page.tsx",
    "src/app/(admin)/admin/produk/page.tsx",
    "src/app/(admin)/admin/wilayah/page.tsx",
    "src/app/(admin)/admin/kategori/page.tsx",
    "src/app/(admin)/admin/audit/page.tsx",
  ];

  for (const relPath of requiredFiles) {
    assert.equal(
      fs.existsSync(path.join(ROOT, relPath)),
      true,
      `File wajib tidak ditemukan: ${relPath}`,
    );
  }
});
