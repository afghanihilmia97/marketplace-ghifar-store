"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { hasSupabaseAdminEnv, hasSupabasePublicEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { normalizeWhatsAppNumber } from "@/lib/utils";
import { requireAuthenticatedUser } from "@/features/auth/queries";
import { getSellerStore } from "@/features/seller/queries";
import {
  DEFAULT_OPERATING_HOURS,
  type OperatingHoursMap,
  type SellerActionState,
} from "@/features/seller/types";

function slugifyText(input: string): string {
  const base = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  return base || "item";
}

function makeUniqueSlug(base: string): string {
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${slugifyText(base)}-${suffix}`;
}

function parseOptionalNumber(raw: FormDataEntryValue | null): number | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : Number.NaN;
}

const storeProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Nama toko minimal 3 karakter.")
    .max(80, "Nama toko maksimal 80 karakter."),
  description: z
    .string()
    .trim()
    .max(1000, "Deskripsi toko maksimal 1000 karakter.")
    .optional(),
  whatsappNumber: z
    .string()
    .trim()
    .min(9, "Nomor WhatsApp toko wajib diisi.")
    .max(20, "Nomor WhatsApp terlalu panjang."),
  districtId: z.string().uuid("Pilih kecamatan toko Anda."),
  villageId: z.string().uuid().optional().or(z.literal("")),
  addressLine: z
    .string()
    .trim()
    .min(8, "Alamat lengkap minimal 8 karakter.")
    .max(300, "Alamat maksimal 300 karakter."),
  postalCode: z.string().trim().max(10).optional(),
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),
  isOpenNow: z.boolean(),
  logoUrl: z.string().trim().url().optional().or(z.literal("")),
  bannerUrl: z.string().trim().url().optional().or(z.literal("")),
  fulfillmentOptions: z.array(z.enum(["pickup", "local_delivery", "cod"])),
  seoTitle: z.string().trim().max(70, "Judul SEO maksimal 70 karakter.").optional(),
  seoDescription: z
    .string()
    .trim()
    .max(160, "Deskripsi SEO maksimal 160 karakter.")
    .optional(),
});

const verificationSchema = z.object({
  businessDocUrl: z
    .string()
    .trim()
    .url("Masukkan tautan dokumen usaha yang valid (https://...).")
    .optional()
    .or(z.literal("")),
  notes: z
    .string()
    .trim()
    .min(10, "Jelaskan singkat usaha dan alamat fisik toko (minimal 10 karakter).")
    .max(600, "Catatan maksimal 600 karakter."),
});

const productSchema = z.object({
  productId: z.string().uuid().optional().or(z.literal("")),
  title: z
    .string()
    .trim()
    .min(3, "Nama produk minimal 3 karakter.")
    .max(120, "Nama produk maksimal 120 karakter."),
  categoryId: z.string().uuid("Pilih kategori produk."),
  priceIdr: z.number().int().min(100, "Harga minimal Rp 100."),
  compareAtPriceIdr: z.number().int().min(100).nullable(),
  unit: z.string().trim().min(1, "Satuan wajib diisi.").max(30),
  shortDescription: z.string().trim().max(220).optional(),
  description: z.string().trim().max(4000).optional(),
  status: z.enum(["draft", "published", "archived"]),
  variants: z.array(z.string().trim().min(1).max(40)).max(12),
  isCustomPrice: z.boolean(),
  stockQty: z.number().int().min(0, "Stok tidak boleh negatif."),
  availabilityStatus: z.enum([
    "in_stock",
    "low_stock",
    "out_of_stock",
    "preorder",
  ]),
  imageUrls: z.array(z.string().url("URL foto tidak valid.")).max(5),
  seoTitle: z.string().trim().max(70).optional(),
  seoDescription: z.string().trim().max(160).optional(),
});

const quickStockSchema = z.object({
  productId: z.string().uuid(),
  stockQty: z.number().int().min(0),
  availabilityStatus: z.enum([
    "in_stock",
    "low_stock",
    "out_of_stock",
    "preorder",
  ]),
});

export async function saveStoreProfileAction(
  _prevState: SellerActionState,
  formData: FormData,
): Promise<SellerActionState> {
  if (!hasSupabasePublicEnv()) {
    return { status: "error", message: "Konfigurasi Supabase belum lengkap." };
  }

  const user = await requireAuthenticatedUser("/seller/toko");
  const existingStore = await getSellerStore(user.id);

  const latitude = parseOptionalNumber(formData.get("latitude"));
  const longitude = parseOptionalNumber(formData.get("longitude"));

  if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
    return {
      status: "error",
      message: "Format koordinat lintang/bujur tidak valid.",
      fieldErrors: {
        latitude: "Gunakan angka desimal, contoh: -6.0174.",
        longitude: "Gunakan angka desimal, contoh: 106.0538.",
      },
    };
  }

  const rawFulfillment = formData
    .getAll("fulfillmentOptions")
    .map((v) => String(v))
    .filter(
      (v): v is "pickup" | "local_delivery" | "cod" =>
        v === "pickup" || v === "local_delivery" || v === "cod",
    );

  const parsed = storeProfileSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? undefined,
    whatsappNumber: formData.get("whatsappNumber"),
    districtId: formData.get("districtId"),
    villageId: formData.get("villageId") ?? "",
    addressLine: formData.get("addressLine"),
    postalCode: formData.get("postalCode") ?? undefined,
    latitude,
    longitude,
    isOpenNow: formData.get("isOpenNow") === "on",
    logoUrl: formData.get("logoUrl") ?? "",
    bannerUrl: formData.get("bannerUrl") ?? "",
    fulfillmentOptions:
      rawFulfillment.length > 0 ? rawFulfillment : ["pickup"],
    seoTitle: formData.get("seoTitle") ?? undefined,
    seoDescription: formData.get("seoDescription") ?? undefined,
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      status: "error",
      message: "Periksa kembali isian profil toko Anda.",
      fieldErrors,
    };
  }

  const normalizedWa = normalizeWhatsAppNumber(parsed.data.whatsappNumber);
  if (!normalizedWa) {
    return {
      status: "error",
      message: "Nomor WhatsApp tidak valid.",
      fieldErrors: {
        whatsappNumber: "Gunakan nomor WhatsApp Indonesia, contoh: 081234567890.",
      },
    };
  }

  const operatingHours: OperatingHoursMap = { ...DEFAULT_OPERATING_HOURS };
  for (const day of Object.keys(DEFAULT_OPERATING_HOURS) as Array<
    keyof OperatingHoursMap
  >) {
    const open = String(formData.get(`hours_${day}_open`) ?? "").trim();
    const close = String(formData.get(`hours_${day}_close`) ?? "").trim();
    const closed = formData.get(`hours_${day}_closed`) === "on";
    operatingHours[day] = {
      open: open || DEFAULT_OPERATING_HOURS[day].open,
      close: close || DEFAULT_OPERATING_HOURS[day].close,
      closed,
    };
  }

  const supabase = await createClient();
  let storeId = existingStore?.id ?? null;

  if (!existingStore) {
    const baseSlug = slugifyText(parsed.data.name);
    const { data: slugConflict } = await supabase
      .from("stores")
      .select("id")
      .eq("slug", baseSlug)
      .maybeSingle();

    const finalSlug = slugConflict ? makeUniqueSlug(parsed.data.name) : baseSlug;

    const { data: insertedStore, error: insertError } = await supabase
      .from("stores")
      .insert({
        owner_id: user.id,
        name: parsed.data.name,
        slug: finalSlug,
        description: parsed.data.description || null,
        logo_url: parsed.data.logoUrl || null,
        banner_url: parsed.data.bannerUrl || null,
        whatsapp_number: normalizedWa,
        status: "pending",
        is_verified: false,
        is_featured: false,
        is_open_now: parsed.data.isOpenNow,
        fulfillment_options: parsed.data.fulfillmentOptions,
        operating_hours: operatingHours,
        seo_title: parsed.data.seoTitle || null,
        seo_description: parsed.data.seoDescription || null,
      })
      .select("id")
      .single();

    if (insertError || !insertedStore) {
      return {
        status: "error",
        message: "Gagal membuat toko. Silakan coba lagi.",
      };
    }

    storeId = insertedStore.id;

    if (user.role === "customer" && hasSupabaseAdminEnv()) {
      try {
        const admin = createAdminClient();
        await admin
          .from("users")
          .update({ role: "seller" })
          .eq("id", user.id)
          .eq("role", "customer");
      } catch {
        // Tetap lanjut karena RLS menggunakan owns_store(store_id).
      }
    }
  } else {
    const { error: updateError } = await supabase
      .from("stores")
      .update({
        name: parsed.data.name,
        description: parsed.data.description || null,
        logo_url: parsed.data.logoUrl || null,
        banner_url: parsed.data.bannerUrl || null,
        whatsapp_number: normalizedWa,
        is_open_now: parsed.data.isOpenNow,
        fulfillment_options: parsed.data.fulfillmentOptions,
        operating_hours: operatingHours,
        seo_title: parsed.data.seoTitle || null,
        seo_description: parsed.data.seoDescription || null,
      })
      .eq("id", existingStore.id);

    if (updateError) {
      return {
        status: "error",
        message: "Gagal memperbarui profil toko.",
      };
    }
  }

  if (storeId) {
    const locationFields = {
      district_id: parsed.data.districtId,
      village_id: parsed.data.villageId || null,
      address_line: parsed.data.addressLine,
      postal_code: parsed.data.postalCode || null,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      is_primary: true,
    };

    if (existingStore?.location?.id) {
      const { error: locError } = await supabase
        .from("store_locations")
        .update(locationFields)
        .eq("id", existingStore.location.id);

      if (locError) {
        return {
          status: "error",
          message: "Profil toko tersimpan, tetapi gagal memperbarui lokasi toko.",
        };
      }
    } else {
      const { error: locError } = await supabase
        .from("store_locations")
        .insert({
          store_id: storeId,
          ...locationFields,
        });

      if (locError) {
        return {
          status: "error",
          message: "Toko terbuat, tetapi gagal menyimpan lokasi utama toko.",
        };
      }
    }
  }

  revalidatePath("/seller", "layout");
  revalidatePath("/");
  revalidatePath("/katalog");

  if (!existingStore) {
    redirect("/seller?created=1");
  }

  return {
    status: "success",
    message: "Profil dan lokasi toko berhasil disimpan.",
  };
}

export async function toggleStoreOpenAction(formData: FormData): Promise<void> {
  if (!hasSupabasePublicEnv()) return;

  const user = await requireAuthenticatedUser("/seller");
  const store = await getSellerStore(user.id);
  if (!store) return;

  const nextOpen = formData.get("nextOpen") === "true";
  const supabase = await createClient();
  await supabase
    .from("stores")
    .update({ is_open_now: nextOpen })
    .eq("id", store.id);

  revalidatePath("/seller", "layout");
  revalidatePath(`/toko/${store.slug}`);
}

export async function submitVerificationAction(
  _prevState: SellerActionState,
  formData: FormData,
): Promise<SellerActionState> {
  if (!hasSupabasePublicEnv()) {
    return { status: "error", message: "Konfigurasi Supabase belum lengkap." };
  }

  const user = await requireAuthenticatedUser("/seller/toko");
  const store = await getSellerStore(user.id);
  if (!store) {
    return {
      status: "error",
      message: "Buat profil toko terlebih dahulu sebelum mengajukan verifikasi.",
    };
  }

  if (store.latestVerification?.status === "pending") {
    return {
      status: "error",
      message: "Pengajuan verifikasi Anda sebelumnya masih menunggu peninjauan admin.",
    };
  }

  const parsed = verificationSchema.safeParse({
    businessDocUrl: formData.get("businessDocUrl") ?? "",
    notes: formData.get("notes") ?? "",
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      status: "error",
      message: "Periksa kembali data pengajuan verifikasi.",
      fieldErrors,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("seller_verifications").insert({
    store_id: store.id,
    applicant_id: user.id,
    business_doc_url: parsed.data.businessDocUrl || null,
    notes: parsed.data.notes,
    status: "pending",
    reviewer_id: null,
  });

  if (error) {
    return {
      status: "error",
      message: "Gagal mengirim pengajuan verifikasi. Silakan coba lagi.",
    };
  }

  revalidatePath("/seller", "layout");
  return {
    status: "success",
    message:
      "Pengajuan verifikasi toko terkirim. Admin akan meninjau data usaha Anda.",
  };
}

export async function saveProductAction(
  _prevState: SellerActionState,
  formData: FormData,
): Promise<SellerActionState> {
  if (!hasSupabasePublicEnv()) {
    return { status: "error", message: "Konfigurasi Supabase belum lengkap." };
  }

  const user = await requireAuthenticatedUser("/seller/produk");
  const store = await getSellerStore(user.id);
  if (!store) {
    return {
      status: "error",
      message: "Lengkapi profil toko terlebih dahulu sebelum menambah produk.",
    };
  }

  const priceIdr = Number(String(formData.get("priceIdr") ?? "").replace(/\D/g, ""));
  const rawCompare = String(formData.get("compareAtPriceIdr") ?? "").replace(/\D/g, "");
  const compareAtPriceIdr = rawCompare ? Number(rawCompare) : null;
  const stockQty = Number(String(formData.get("stockQty") ?? "0").replace(/\D/g, ""));

  const rawImageUrls = String(formData.get("imageUrls") ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const rawVariants = String(formData.get("variants") ?? "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, 12);

  const parsed = productSchema.safeParse({
    productId: formData.get("productId") ?? "",
    title: formData.get("title"),
    categoryId: formData.get("categoryId"),
    priceIdr,
    compareAtPriceIdr,
    unit: formData.get("unit") || "pcs",
    shortDescription: formData.get("shortDescription") ?? undefined,
    description: formData.get("description") ?? undefined,
    status: formData.get("status") || "published",
    variants: rawVariants,
    isCustomPrice: formData.get("isCustomPrice") === "on",
    stockQty,
    availabilityStatus: formData.get("availabilityStatus") || "in_stock",
    imageUrls: rawImageUrls,
    seoTitle: formData.get("seoTitle") ?? undefined,
    seoDescription: formData.get("seoDescription") ?? undefined,
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      status: "error",
      message: "Periksa kembali isian data produk.",
      fieldErrors,
    };
  }

  if (
    parsed.data.compareAtPriceIdr !== null &&
    parsed.data.compareAtPriceIdr <= parsed.data.priceIdr
  ) {
    return {
      status: "error",
      message: "Harga coret harus lebih besar dari harga jual.",
      fieldErrors: {
        compareAtPriceIdr: "Harga coret harus lebih besar dari harga jual.",
      },
    };
  }

  const supabase = await createClient();
  let productId = parsed.data.productId || null;

  if (!productId) {
    const baseSlug = slugifyText(parsed.data.title);
    const { data: conflict } = await supabase
      .from("products")
      .select("id")
      .eq("slug", baseSlug)
      .maybeSingle();

    const finalSlug = conflict ? makeUniqueSlug(parsed.data.title) : baseSlug;

    const { data: inserted, error: insertError } = await supabase
      .from("products")
      .insert({
        store_id: store.id,
        category_id: parsed.data.categoryId,
        title: parsed.data.title,
        slug: finalSlug,
        short_description: parsed.data.shortDescription || null,
        description: parsed.data.description || null,
        price_idr: parsed.data.priceIdr,
        compare_at_price_idr: parsed.data.compareAtPriceIdr,
        unit: parsed.data.unit,
        status: parsed.data.status,
        variants: parsed.data.variants,
        is_custom_price: parsed.data.isCustomPrice,
        is_featured: false,
        seo_title: parsed.data.seoTitle || null,
        seo_description: parsed.data.seoDescription || null,
      })
      .select("id")
      .single();

    if (insertError || !inserted) {
      return {
        status: "error",
        message: "Gagal menyimpan produk baru. Silakan coba lagi.",
      };
    }

    productId = inserted.id;
  } else {
    const { error: updateError } = await supabase
      .from("products")
      .update({
        category_id: parsed.data.categoryId,
        title: parsed.data.title,
        short_description: parsed.data.shortDescription || null,
        description: parsed.data.description || null,
        price_idr: parsed.data.priceIdr,
        compare_at_price_idr: parsed.data.compareAtPriceIdr,
        unit: parsed.data.unit,
        status: parsed.data.status,
        variants: parsed.data.variants,
        is_custom_price: parsed.data.isCustomPrice,
        seo_title: parsed.data.seoTitle || null,
        seo_description: parsed.data.seoDescription || null,
      })
      .eq("id", productId)
      .eq("store_id", store.id);

    if (updateError) {
      return {
        status: "error",
        message: "Gagal memperbarui data produk.",
      };
    }
  }

  const nowIso = new Date().toISOString();
  await supabase.from("product_availability").upsert(
    {
      product_id: productId,
      stock_qty: parsed.data.stockQty,
      status: parsed.data.availabilityStatus,
      last_confirmed_at: nowIso,
    },
    { onConflict: "product_id" },
  );

  await supabase.from("product_images").delete().eq("product_id", productId);
  if (parsed.data.imageUrls.length > 0) {
    await supabase.from("product_images").insert(
      parsed.data.imageUrls.map((url, idx) => ({
        product_id: productId as string,
        url,
        alt_text: parsed.data.title,
        sort_order: idx,
        is_primary: idx === 0,
      })),
    );
  }

  revalidatePath("/seller", "layout");
  revalidatePath("/katalog");
  revalidatePath("/");
  redirect("/seller/produk?saved=1");
}

export async function confirmProductStockAction(
  formData: FormData,
): Promise<void> {
  if (!hasSupabasePublicEnv()) return;

  const user = await requireAuthenticatedUser("/seller/produk");
  const store = await getSellerStore(user.id);
  if (!store) return;

  const parsed = quickStockSchema.safeParse({
    productId: formData.get("productId"),
    stockQty: Number(String(formData.get("stockQty") ?? "0").replace(/\D/g, "")),
    availabilityStatus: formData.get("availabilityStatus"),
  });

  if (!parsed.success) return;

  const supabase = await createClient();
  const { data: ownedProduct } = await supabase
    .from("products")
    .select("id")
    .eq("id", parsed.data.productId)
    .eq("store_id", store.id)
    .maybeSingle();

  if (!ownedProduct) return;

  await supabase.from("product_availability").upsert(
    {
      product_id: ownedProduct.id,
      stock_qty: parsed.data.stockQty,
      status: parsed.data.availabilityStatus,
      last_confirmed_at: new Date().toISOString(),
    },
    { onConflict: "product_id" },
  );

  revalidatePath("/seller", "layout");
  revalidatePath("/katalog");
}

export async function deleteProductAction(formData: FormData): Promise<void> {
  if (!hasSupabasePublicEnv()) return;

  const user = await requireAuthenticatedUser("/seller/produk");
  const store = await getSellerStore(user.id);
  if (!store) return;

  const productId = String(formData.get("productId") ?? "");
  if (!productId) return;

  const supabase = await createClient();
  await supabase
    .from("products")
    .delete()
    .eq("id", productId)
    .eq("store_id", store.id);

  revalidatePath("/seller", "layout");
  revalidatePath("/katalog");
  revalidatePath("/");
}

export async function importProductsCsvAction(
  _prevState: SellerActionState,
  formData: FormData,
): Promise<SellerActionState> {
  if (!hasSupabasePublicEnv()) {
    return { status: "error", message: "Konfigurasi Supabase belum lengkap." };
  }

  const user = await requireAuthenticatedUser("/seller/produk");
  const store = await getSellerStore(user.id);
  if (!store) {
    return { status: "error", message: "Buat profil toko terlebih dahulu." };
  }

  const categoryId = String(formData.get("categoryId") ?? "").trim();
  const csvText = String(formData.get("csvText") ?? "").trim();
  if (!categoryId || !csvText) {
    return {
      status: "error",
      message: "Pilih kategori dan tempel data CSV terlebih dahulu.",
    };
  }

  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { status: "error", message: "Data CSV kosong." };
  }

  const startIndex = lines[0]?.toLowerCase().startsWith("title,") ? 1 : 0;
  const dataLines = lines.slice(startIndex, startIndex + 50);

  const supabase = await createClient();
  let importedCount = 0;

  for (const line of dataLines) {
    const cols = line.split(",").map((c) => c.trim());
    const title = cols[0] ?? "";
    const priceIdr = Number((cols[1] ?? "").replace(/\D/g, ""));
    const unit = cols[2] || "pcs";
    const stockQty = Math.max(0, Number((cols[3] ?? "10").replace(/\D/g, "")) || 0);
    const shortDesc = cols.slice(4).join(", ") || null;

    if (title.length < 3 || !Number.isFinite(priceIdr) || priceIdr < 100) {
      continue;
    }

    const { data: inserted } = await supabase
      .from("products")
      .insert({
        store_id: store.id,
        category_id: categoryId,
        title: title.slice(0, 120),
        slug: makeUniqueSlug(title),
        short_description: shortDesc ? shortDesc.slice(0, 220) : null,
        price_idr: Math.round(priceIdr),
        unit: unit.slice(0, 30),
        status: "published",
        is_featured: false,
      })
      .select("id")
      .single();

    if (inserted) {
      await supabase.from("product_availability").upsert(
        {
          product_id: inserted.id,
          stock_qty: stockQty,
          status: stockQty > 0 ? "in_stock" : "out_of_stock",
          last_confirmed_at: new Date().toISOString(),
        },
        { onConflict: "product_id" },
      );
      importedCount += 1;
    }
  }

  if (importedCount === 0) {
    return {
      status: "error",
      message:
        "Tidak ada baris valid yang berhasil diimpor. Periksa format CSV (title,price_idr,unit,stock_qty,short_description).",
    };
  }

  revalidatePath("/seller", "layout");
  revalidatePath("/katalog");
  revalidatePath("/");
  return {
    status: "success",
    message: `${importedCount} produk berhasil diimpor dan ditayangkan.`,
  };
}
