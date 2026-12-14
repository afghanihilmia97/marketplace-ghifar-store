"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type ReviewActionState = {
  status: "idle" | "error" | "success";
  message: string | null;
};

const reviewSchema = z.object({
  productId: z.string().uuid(),
  storeId: z.string().uuid(),
  productSlug: z.string().min(1),
  rating: z.coerce.number().int().min(1, "Pilih rating 1 sampai 5.").max(5),
  comment: z
    .string()
    .trim()
    .min(5, "Tulis ulasan minimal 5 karakter.")
    .max(500, "Ulasan maksimal 500 karakter."),
});

export async function submitReviewAction(
  _prevState: ReviewActionState,
  formData: FormData,
): Promise<ReviewActionState> {
  if (!hasSupabasePublicEnv()) {
    return { status: "error", message: "Konfigurasi Supabase belum lengkap." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      status: "error",
      message: "Silakan masuk terlebih dahulu untuk menulis ulasan.",
    };
  }

  const parsed = reviewSchema.safeParse({
    productId: formData.get("productId"),
    storeId: formData.get("storeId"),
    productSlug: formData.get("productSlug"),
    rating: formData.get("rating"),
    comment: formData.get("comment"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Isian ulasan tidak valid.",
    };
  }

  const { error } = await supabase.from("reviews").insert({
    product_id: parsed.data.productId,
    store_id: parsed.data.storeId,
    user_id: user.id,
    rating: parsed.data.rating,
    comment: parsed.data.comment,
    is_published: true,
  });

  if (error) {
    return {
      status: "error",
      message:
        error.code === "23505"
          ? "Anda sudah memberikan ulasan untuk produk ini."
          : "Gagal menyimpan ulasan. Silakan coba lagi.",
    };
  }

  revalidatePath(`/produk/${parsed.data.productSlug}`);
  return {
    status: "success",
    message: "Terima kasih, ulasan Anda telah diterbitkan.",
  };
}
