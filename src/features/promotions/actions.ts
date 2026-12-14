"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/features/auth/queries";
import { getSellerStore } from "@/features/seller/queries";
import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type PromotionActionState = {
  status: "idle" | "error" | "success";
  message: string | null;
};

const createPromoSchema = z.object({
  title: z
    .string()
    .trim()
    .min(4, "Judul promo minimal 4 karakter.")
    .max(100, "Judul promo maksimal 100 karakter."),
  discountLabel: z
    .string()
    .trim()
    .min(2, "Label promo minimal 2 karakter (contoh: Diskon 10% atau Gratis Antar).")
    .max(40),
  description: z.string().trim().max(400).optional(),
  startsAt: z.string().min(1, "Tanggal mulai wajib diisi."),
  endsAt: z.string().min(1, "Tanggal berakhir wajib diisi."),
});

function makePromoSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const rand = Math.random().toString(36).slice(2, 6);
  return `${base || "promo"}-${rand}`;
}

export async function createPromotionAction(
  _prevState: PromotionActionState,
  formData: FormData,
): Promise<PromotionActionState> {
  if (!hasSupabasePublicEnv()) {
    return { status: "error", message: "Konfigurasi Supabase belum lengkap." };
  }

  const user = await requireAuthenticatedUser("/seller/promo");
  const store = await getSellerStore(user.id);
  if (!store) {
    return {
      status: "error",
      message: "Buat profil toko terlebih dahulu sebelum membuat promo.",
    };
  }

  const parsed = createPromoSchema.safeParse({
    title: formData.get("title"),
    discountLabel: formData.get("discountLabel"),
    description: formData.get("description") ?? undefined,
    startsAt: formData.get("startsAt"),
    endsAt: formData.get("endsAt"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Isian promo tidak valid.",
    };
  }

  const startDate = new Date(`${parsed.data.startsAt}T00:00:00+07:00`);
  const endDate = new Date(`${parsed.data.endsAt}T23:59:59+07:00`);

  if (
    Number.isNaN(startDate.getTime()) ||
    Number.isNaN(endDate.getTime()) ||
    endDate <= startDate
  ) {
    return {
      status: "error",
      message: "Tanggal berakhir harus lebih besar atau sama dengan tanggal mulai.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("promotions").insert({
    store_id: store.id,
    title: parsed.data.title,
    slug: makePromoSlug(parsed.data.title),
    discount_label: parsed.data.discountLabel,
    description: parsed.data.description || null,
    starts_at: startDate.toISOString(),
    ends_at: endDate.toISOString(),
    is_active: true,
  });

  if (error) {
    return {
      status: "error",
      message: `Gagal menyimpan promo: ${error.message}`,
    };
  }

  revalidatePath("/seller/promo");
  revalidatePath("/");
  revalidatePath(`/toko/${store.slug}`);
  return {
    status: "success",
    message: "Promo lokal berhasil dibuat dan diaktifkan.",
  };
}

export async function togglePromotionAction(formData: FormData): Promise<void> {
  if (!hasSupabasePublicEnv()) return;
  const user = await requireAuthenticatedUser("/seller/promo");
  const store = await getSellerStore(user.id);
  if (!store) return;

  const promoId = String(formData.get("promoId") ?? "");
  const nextActive = formData.get("nextActive") === "true";
  if (!promoId) return;

  const supabase = await createClient();
  await supabase
    .from("promotions")
    .update({ is_active: nextActive })
    .eq("id", promoId)
    .eq("store_id", store.id);

  revalidatePath("/seller/promo");
  revalidatePath("/");
  revalidatePath(`/toko/${store.slug}`);
}

export async function deletePromotionAction(formData: FormData): Promise<void> {
  if (!hasSupabasePublicEnv()) return;
  const user = await requireAuthenticatedUser("/seller/promo");
  const store = await getSellerStore(user.id);
  if (!store) return;

  const promoId = String(formData.get("promoId") ?? "");
  if (!promoId) return;

  const supabase = await createClient();
  await supabase
    .from("promotions")
    .delete()
    .eq("id", promoId)
    .eq("store_id", store.id);

  revalidatePath("/seller/promo");
  revalidatePath("/");
  revalidatePath(`/toko/${store.slug}`);
}
