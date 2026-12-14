"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";
import { requireAdminUser } from "@/features/auth/queries";
import type { AdminActionState } from "@/features/admin/types";

function slugifyText(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "item"
  );
}

async function writeAuditLog(
  actorId: string,
  action: string,
  entityType: string,
  entityId: string | null,
  metadata: Record<string, Json | undefined> = {},
) {
  const supabase = await createClient();
  await supabase.from("audit_logs").insert({
    actor_id: actorId,
    action,
    entity_type: entityType,
    entity_id: entityId,
    metadata,
  });
}

const updateStoreSchema = z.object({
  storeId: z.string().uuid(),
  status: z.enum(["pending", "active", "suspended"]).optional(),
  isVerified: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
});

const reviewVerificationSchema = z.object({
  verificationId: z.string().uuid(),
  storeId: z.string().uuid(),
  decision: z.enum(["approved", "rejected"]),
  reviewNotes: z.string().trim().max(400).optional(),
});

const moderateProductSchema = z.object({
  productId: z.string().uuid(),
  status: z.enum(["published", "draft", "archived", "rejected"]),
});

const createDistrictSchema = z.object({
  cityName: z.string().trim().min(2, "Nama kota/kabupaten wajib diisi.").max(80),
  provinceName: z.string().trim().min(2, "Nama provinsi wajib diisi.").max(80),
  name: z.string().trim().min(2, "Nama kecamatan wajib diisi.").max(80),
  isPilot: z.boolean(),
});

const createCategorySchema = z.object({
  name: z.string().trim().min(2, "Nama kategori minimal 2 karakter.").max(80),
  parentId: z.string().uuid().optional().or(z.literal("")),
  sortOrder: z.coerce.number().int().min(0).max(999).default(50),
});

export async function adminUpdateStoreAction(formData: FormData): Promise<void> {
  if (!hasSupabasePublicEnv()) return;
  const admin = await requireAdminUser("/admin/toko");

  const statusRaw = formData.get("status");
  const isVerifiedRaw = formData.get("isVerified");
  const isFeaturedRaw = formData.get("isFeatured");

  const parsed = updateStoreSchema.safeParse({
    storeId: formData.get("storeId"),
    status: typeof statusRaw === "string" && statusRaw ? statusRaw : undefined,
    isVerified:
      typeof isVerifiedRaw === "string" ? isVerifiedRaw === "true" : undefined,
    isFeatured:
      typeof isFeaturedRaw === "string" ? isFeaturedRaw === "true" : undefined,
  });

  if (!parsed.success) {
    redirect(
      `/admin/toko?error=${encodeURIComponent("Data aksi toko tidak valid.")}`,
    );
  }

  const patch: {
    status?: "pending" | "active" | "suspended";
    is_verified?: boolean;
    is_featured?: boolean;
  } = {};

  if (parsed.data.status !== undefined) patch.status = parsed.data.status;
  if (parsed.data.isVerified !== undefined)
    patch.is_verified = parsed.data.isVerified;
  if (parsed.data.isFeatured !== undefined)
    patch.is_featured = parsed.data.isFeatured;

  if (Object.keys(patch).length === 0) {
    redirect(
      `/admin/toko?error=${encodeURIComponent("Tidak ada perubahan yang dikirim.")}`,
    );
  }

  const supabase = await createClient();
  const { data: updatedRows, error } = await supabase
    .from("stores")
    .update(patch)
    .eq("id", parsed.data.storeId)
    .select("id, status, is_verified");

  if (error) {
    console.error("[adminUpdateStoreAction]", error);
    redirect(
      `/admin/toko?error=${encodeURIComponent(`Gagal memperbarui toko: ${error.message}`)}`,
    );
  }

  if (!updatedRows || updatedRows.length === 0) {
    redirect(
      `/admin/toko?error=${encodeURIComponent("Tidak ada baris toko yang terbarui. Pastikan akun Anda sudah ber-role admin di tabel public.users.")}`,
    );
  }

  await writeAuditLog(
    admin.id,
    "admin_update_store",
    "store",
    parsed.data.storeId,
    patch,
  );

  revalidatePath("/admin", "layout");
  revalidatePath("/seller", "layout");
  revalidatePath("/");
  revalidatePath("/katalog");

  const noticeText =
    patch.status === "active" && patch.is_verified === true
      ? "Toko berhasil diaktifkan dan ditandai terverifikasi."
      : patch.status === "active"
        ? "Toko berhasil diaktifkan."
        : patch.status === "suspended"
          ? "Toko berhasil ditangguhkan."
          : patch.is_verified === true
            ? "Toko berhasil ditandai terverifikasi."
            : "Perubahan toko berhasil disimpan.";

  redirect(`/admin/toko?saved=${encodeURIComponent(noticeText)}`);
}

export async function adminReviewVerificationAction(
  formData: FormData,
): Promise<void> {
  if (!hasSupabasePublicEnv()) return;
  const admin = await requireAdminUser("/admin/toko");

  const parsed = reviewVerificationSchema.safeParse({
    verificationId: formData.get("verificationId"),
    storeId: formData.get("storeId"),
    decision: formData.get("decision"),
    reviewNotes: formData.get("reviewNotes") ?? undefined,
  });

  if (!parsed.success) return;

  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const { error } = await supabase
    .from("seller_verifications")
    .update({
      status: parsed.data.decision,
      reviewer_id: admin.id,
      review_notes: parsed.data.reviewNotes || null,
      reviewed_at: nowIso,
    })
    .eq("id", parsed.data.verificationId);

  if (error) return;

  if (parsed.data.decision === "approved") {
    await supabase
      .from("stores")
      .update({
        status: "active",
        is_verified: true,
      })
      .eq("id", parsed.data.storeId);
  }

  await writeAuditLog(
    admin.id,
    `verification_${parsed.data.decision}`,
    "seller_verification",
    parsed.data.verificationId,
    {
      store_id: parsed.data.storeId,
      review_notes: parsed.data.reviewNotes || null,
    },
  );

  revalidatePath("/admin", "layout");
  revalidatePath("/seller", "layout");
  revalidatePath("/");
  revalidatePath("/katalog");
}

export async function adminModerateProductAction(
  formData: FormData,
): Promise<void> {
  if (!hasSupabasePublicEnv()) return;
  const admin = await requireAdminUser("/admin/produk");

  const parsed = moderateProductSchema.safeParse({
    productId: formData.get("productId"),
    status: formData.get("status"),
  });

  if (!parsed.success) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from("products")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.productId);

  if (!error) {
    await writeAuditLog(
      admin.id,
      "admin_moderate_product",
      "product",
      parsed.data.productId,
      { status: parsed.data.status },
    );
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/seller", "layout");
  revalidatePath("/katalog");
  revalidatePath("/");
}

export async function adminToggleProductFeaturedAction(
  formData: FormData,
): Promise<void> {
  if (!hasSupabasePublicEnv()) return;
  const admin = await requireAdminUser("/admin/produk");

  const productId = String(formData.get("productId") ?? "");
  const nextFeatured = formData.get("nextFeatured") === "true";
  if (!productId) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from("products")
    .update({ is_featured: nextFeatured })
    .eq("id", productId);

  if (!error) {
    await writeAuditLog(
      admin.id,
      "admin_toggle_product_featured",
      "product",
      productId,
      { is_featured: nextFeatured },
    );
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/katalog");
  revalidatePath("/");
}

export async function adminCreateDistrictAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!hasSupabasePublicEnv()) {
    return { status: "error", message: "Konfigurasi Supabase belum lengkap." };
  }
  const admin = await requireAdminUser("/admin/wilayah");

  const parsed = createDistrictSchema.safeParse({
    cityName: formData.get("cityName"),
    provinceName: formData.get("provinceName"),
    name: formData.get("name"),
    isPilot: formData.get("isPilot") === "on",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Data wilayah tidak valid.",
    };
  }

  const supabase = await createClient();
  const citySlug = slugifyText(
    parsed.data.cityName.replace(/^(kota|kabupaten|kab\.?)\s+/i, ""),
  );
  const slug = slugifyText(parsed.data.name);

  const { data, error } = await supabase
    .from("districts")
    .insert({
      city_name: parsed.data.cityName,
      city_slug: citySlug,
      province_name: parsed.data.provinceName,
      name: parsed.data.name,
      slug,
      is_pilot: parsed.data.isPilot,
      is_active: true,
    })
    .select("id")
    .single();

  if (error) {
    return {
      status: "error",
      message: `Gagal menambah kecamatan: ${error.message}`,
    };
  }

  await writeAuditLog(
    admin.id,
    "admin_create_district",
    "district",
    data?.id ?? null,
    { city: parsed.data.cityName, district: parsed.data.name },
  );

  revalidatePath("/admin", "layout");
  revalidatePath("/seller/toko");
  revalidatePath("/katalog");
  return {
    status: "success",
    message: `Kecamatan ${parsed.data.name} (${parsed.data.cityName}) berhasil ditambahkan.`,
  };
}

export async function adminToggleDistrictAction(
  formData: FormData,
): Promise<void> {
  if (!hasSupabasePublicEnv()) return;
  const admin = await requireAdminUser("/admin/wilayah");

  const districtId = String(formData.get("districtId") ?? "");
  const field = String(formData.get("field") ?? "");
  const nextVal = formData.get("nextValue") === "true";

  if (!districtId || (field !== "is_pilot" && field !== "is_active")) return;

  const supabase = await createClient();
  const patch =
    field === "is_pilot" ? { is_pilot: nextVal } : { is_active: nextVal };

  const { error } = await supabase
    .from("districts")
    .update(patch)
    .eq("id", districtId);

  if (!error) {
    await writeAuditLog(
      admin.id,
      `admin_toggle_district_${field}`,
      "district",
      districtId,
      patch,
    );
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/seller/toko");
  revalidatePath("/katalog");
}

export async function adminCreateCategoryAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!hasSupabasePublicEnv()) {
    return { status: "error", message: "Konfigurasi Supabase belum lengkap." };
  }
  const admin = await requireAdminUser("/admin/kategori");

  const parsed = createCategorySchema.safeParse({
    name: formData.get("name"),
    parentId: formData.get("parentId") ?? "",
    sortOrder: formData.get("sortOrder") ?? 50,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Data kategori tidak valid.",
    };
  }

  const supabase = await createClient();
  const slug = slugifyText(parsed.data.name);

  const { data, error } = await supabase
    .from("categories")
    .insert({
      name: parsed.data.name,
      slug,
      parent_id: parsed.data.parentId || null,
      sort_order: parsed.data.sortOrder,
      is_active: true,
    })
    .select("id")
    .single();

  if (error) {
    return {
      status: "error",
      message: `Gagal menambah kategori: ${error.message}`,
    };
  }

  await writeAuditLog(
    admin.id,
    "admin_create_category",
    "category",
    data?.id ?? null,
    { name: parsed.data.name, slug },
  );

  revalidatePath("/admin", "layout");
  revalidatePath("/katalog");
  revalidatePath("/");
  return {
    status: "success",
    message: `Kategori "${parsed.data.name}" berhasil ditambahkan.`,
  };
}

export async function adminToggleCategoryAction(
  formData: FormData,
): Promise<void> {
  if (!hasSupabasePublicEnv()) return;
  const admin = await requireAdminUser("/admin/kategori");

  const categoryId = String(formData.get("categoryId") ?? "");
  const nextActive = formData.get("nextActive") === "true";
  if (!categoryId) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from("categories")
    .update({ is_active: nextActive })
    .eq("id", categoryId);

  if (!error) {
    await writeAuditLog(
      admin.id,
      "admin_toggle_category",
      "category",
      categoryId,
      { is_active: nextActive },
    );
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/katalog");
  revalidatePath("/");
}

export async function adminResolveReportAction(
  formData: FormData,
): Promise<void> {
  if (!hasSupabasePublicEnv()) return;
  const admin = await requireAdminUser("/admin/audit");

  const reportId = String(formData.get("reportId") ?? "");
  const nextStatus = String(formData.get("nextStatus") ?? "");
  if (
    !reportId ||
    (nextStatus !== "resolved" && nextStatus !== "dismissed")
  ) {
    return;
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("reports")
    .update({
      status: nextStatus,
      resolved_by: admin.id,
      resolved_at: new Date().toISOString(),
    })
    .eq("id", reportId);

  if (!error) {
    await writeAuditLog(
      admin.id,
      `admin_report_${nextStatus}`,
      "report",
      reportId,
      { status: nextStatus },
    );
  }

  revalidatePath("/admin", "layout");
}

const updateUserSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(["customer", "seller", "admin"]).optional(),
  isActive: z.boolean().optional(),
});

export async function adminUpdateUserAction(formData: FormData): Promise<void> {
  if (!hasSupabasePublicEnv()) return;
  const admin = await requireAdminUser("/admin/pengguna");

  const roleRaw = formData.get("role");
  const isActiveRaw = formData.get("isActive");
  const parsed = updateUserSchema.safeParse({
    userId: formData.get("userId"),
    role: typeof roleRaw === "string" && roleRaw ? roleRaw : undefined,
    isActive:
      typeof isActiveRaw === "string" ? isActiveRaw === "true" : undefined,
  });

  if (!parsed.success) return;

  // Cegah admin menonaktifkan atau mencabut role admin dirinya sendiri secara tidak sengaja
  if (parsed.data.userId === admin.id) {
    redirect(
      `/admin/pengguna?error=${encodeURIComponent("Anda tidak dapat mengubah role atau menonaktifkan akun Anda sendiri.")}`,
    );
  }

  const patch: {
    role?: "customer" | "seller" | "admin";
    is_active?: boolean;
  } = {};
  if (parsed.data.role !== undefined) patch.role = parsed.data.role;
  if (parsed.data.isActive !== undefined) patch.is_active = parsed.data.isActive;
  if (Object.keys(patch).length === 0) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from("users")
    .update(patch)
    .eq("id", parsed.data.userId);

  if (error) {
    redirect(
      `/admin/pengguna?error=${encodeURIComponent(`Gagal memperbarui pengguna: ${error.message}`)}`,
    );
  }

  await writeAuditLog(
    admin.id,
    "admin_update_user",
    "user",
    parsed.data.userId,
    patch,
  );

  revalidatePath("/admin", "layout");
  redirect(
    `/admin/pengguna?saved=${encodeURIComponent("Data pengguna berhasil diperbarui.")}`,
  );
}

const createVillageSchema = z.object({
  districtId: z.string().uuid("Pilih kecamatan terlebih dahulu."),
  name: z.string().trim().min(2, "Nama kelurahan minimal 2 karakter.").max(80),
  postalCode: z.string().trim().max(10).optional(),
});

export async function adminCreateVillageAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!hasSupabasePublicEnv()) {
    return { status: "error", message: "Konfigurasi Supabase belum lengkap." };
  }
  const admin = await requireAdminUser("/admin/wilayah");

  const parsed = createVillageSchema.safeParse({
    districtId: formData.get("districtId"),
    name: formData.get("name"),
    postalCode: formData.get("postalCode") ?? undefined,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Data kelurahan tidak valid.",
    };
  }

  const supabase = await createClient();
  const slug = slugifyText(parsed.data.name);

  const { data, error } = await supabase
    .from("villages")
    .insert({
      district_id: parsed.data.districtId,
      name: parsed.data.name,
      slug,
      postal_code: parsed.data.postalCode || null,
      is_active: true,
    })
    .select("id")
    .single();

  if (error) {
    return {
      status: "error",
      message: `Gagal menambah kelurahan: ${error.message}`,
    };
  }

  await writeAuditLog(
    admin.id,
    "admin_create_village",
    "village",
    data?.id ?? null,
    { district_id: parsed.data.districtId, name: parsed.data.name },
  );

  revalidatePath("/admin", "layout");
  revalidatePath("/seller/toko");
  return {
    status: "success",
    message: `Kelurahan ${parsed.data.name} berhasil ditambahkan.`,
  };
}

const saveSettingSchema = z.object({
  key: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9_]+$/, "Kunci pengaturan hanya boleh huruf kecil, angka, dan garis bawah."),
  valueText: z.string().trim().max(500),
  description: z.string().trim().max(200).optional(),
  isPublic: z.boolean(),
});

export async function adminSaveSettingAction(
  _prevState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!hasSupabasePublicEnv()) {
    return { status: "error", message: "Konfigurasi Supabase belum lengkap." };
  }
  const admin = await requireAdminUser("/admin/pengaturan");

  const parsed = saveSettingSchema.safeParse({
    key: formData.get("key"),
    valueText: formData.get("valueText") ?? "",
    description: formData.get("description") ?? undefined,
    isPublic: formData.get("isPublic") === "on",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Data pengaturan tidak valid.",
    };
  }

  let jsonValue: Json = parsed.data.valueText;
  if (parsed.data.valueText === "true") jsonValue = true;
  else if (parsed.data.valueText === "false") jsonValue = false;
  else if (/^\d+$/.test(parsed.data.valueText)) {
    jsonValue = Number(parsed.data.valueText);
  }

  const supabase = await createClient();
  const { error } = await supabase.from("platform_settings").upsert(
    {
      key: parsed.data.key,
      value: jsonValue,
      description: parsed.data.description || null,
      is_public: parsed.data.isPublic,
      updated_by: admin.id,
    },
    { onConflict: "key" },
  );

  if (error) {
    return {
      status: "error",
      message: `Gagal menyimpan pengaturan: ${error.message}`,
    };
  }

  await writeAuditLog(
    admin.id,
    "admin_save_setting",
    "platform_setting",
    null,
    { key: parsed.data.key, is_public: parsed.data.isPublic },
  );

  revalidatePath("/admin", "layout");
  revalidatePath("/");
  return {
    status: "success",
    message: `Pengaturan "${parsed.data.key}" berhasil disimpan.`,
  };
}
