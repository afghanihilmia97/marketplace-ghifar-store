"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminUser } from "@/features/auth/queries";
import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type CollectionActionState = {
  status: "idle" | "error" | "success";
  message: string | null;
};

const createCollectionSchema = z.object({
  title: z.string().trim().min(3, "Judul koleksi minimal 3 karakter.").max(80),
  description: z.string().trim().max(300).optional(),
});

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 50) || "koleksi"
  );
}

export async function createCollectionAction(
  _prevState: CollectionActionState,
  formData: FormData,
): Promise<CollectionActionState> {
  if (!hasSupabasePublicEnv()) {
    return { status: "error", message: "Konfigurasi Supabase belum lengkap." };
  }
  await requireAdminUser("/admin/koleksi");

  const parsed = createCollectionSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description") ?? undefined,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Data koleksi tidak valid.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("collections").insert({
    title: parsed.data.title,
    slug: slugify(parsed.data.title),
    description: parsed.data.description || null,
    is_active: true,
  });

  if (error) {
    return {
      status: "error",
      message: `Gagal membuat koleksi: ${error.message}`,
    };
  }

  revalidatePath("/admin/koleksi");
  revalidatePath("/");
  return {
    status: "success",
    message: `Koleksi "${parsed.data.title}" berhasil dibuat.`,
  };
}

export async function addProductToCollectionAction(
  formData: FormData,
): Promise<void> {
  if (!hasSupabasePublicEnv()) return;
  await requireAdminUser("/admin/koleksi");

  const collectionId = String(formData.get("collectionId") ?? "");
  const productId = String(formData.get("productId") ?? "");
  if (!collectionId || !productId) return;

  const supabase = await createClient();
  await supabase
    .from("collection_products")
    .upsert(
      { collection_id: collectionId, product_id: productId },
      { onConflict: "collection_id,product_id" },
    );

  revalidatePath("/admin/koleksi");
  revalidatePath("/");
}
