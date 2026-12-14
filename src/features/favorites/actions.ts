"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

const toggleSchema = z.object({
  productId: z.string().uuid(),
});

export async function toggleFavoriteAction(input: {
  productId: string;
}): Promise<{ ok: boolean; isFavorited: boolean; error?: string }> {
  if (!hasSupabasePublicEnv()) {
    return { ok: false, isFavorited: false, error: "Supabase belum siap." };
  }

  const parsed = toggleSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, isFavorited: false, error: "Produk tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      isFavorited: false,
      error: "Masuk terlebih dahulu untuk menyimpan produk favorit.",
    };
  }

  const { data: existing } = await supabase
    .from("favorites")
    .select("id")
    .eq("user_id", user.id)
    .eq("product_id", parsed.data.productId)
    .maybeSingle();

  if (existing) {
    await supabase.from("favorites").delete().eq("id", existing.id);
    revalidatePath("/favorit");
    return { ok: true, isFavorited: false };
  }

  const { error } = await supabase.from("favorites").insert({
    user_id: user.id,
    product_id: parsed.data.productId,
  });

  if (error) {
    return {
      ok: false,
      isFavorited: false,
      error: "Gagal menyimpan produk favorit.",
    };
  }

  revalidatePath("/favorit");
  return { ok: true, isFavorited: true };
}
