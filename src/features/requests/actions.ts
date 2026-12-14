"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { normalizeWhatsAppNumber } from "@/lib/utils";

export type BuyerRequestActionState = {
  status: "idle" | "error" | "success";
  message: string | null;
};

const requestSchema = z.object({
  requesterName: z.string().trim().min(2, "Nama minimal 2 karakter.").max(80),
  whatsappNumber: z
    .string()
    .trim()
    .min(9, "Nomor WhatsApp wajib diisi.")
    .max(20),
  districtId: z.string().uuid().optional().or(z.literal("")),
  categoryId: z.string().uuid().optional().or(z.literal("")),
  title: z
    .string()
    .trim()
    .min(5, "Tuliskan kebutuhan barang/jasa minimal 5 karakter.")
    .max(140),
  details: z.string().trim().max(500).optional(),
  budgetIdr: z.number().int().min(0).nullable(),
});

export async function createBuyerRequestAction(
  _prevState: BuyerRequestActionState,
  formData: FormData,
): Promise<BuyerRequestActionState> {
  if (!hasSupabasePublicEnv()) {
    return { status: "error", message: "Konfigurasi Supabase belum lengkap." };
  }

  const rawBudget = String(formData.get("budgetIdr") ?? "").replace(/\D/g, "");
  const budgetIdr = rawBudget ? Number(rawBudget) : null;

  const parsed = requestSchema.safeParse({
    requesterName: formData.get("requesterName"),
    whatsappNumber: formData.get("whatsappNumber"),
    districtId: formData.get("districtId") ?? "",
    categoryId: formData.get("categoryId") ?? "",
    title: formData.get("title"),
    details: formData.get("details") ?? undefined,
    budgetIdr,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Isian permintaan tidak valid.",
    };
  }

  const normalizedWa = normalizeWhatsAppNumber(parsed.data.whatsappNumber);
  if (!normalizedWa) {
    return {
      status: "error",
      message: "Format nomor WhatsApp tidak valid (contoh: 081234567890).",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.from("buyer_requests").insert({
    user_id: user?.id ?? null,
    requester_name: parsed.data.requesterName,
    whatsapp_number: normalizedWa,
    district_id: parsed.data.districtId || null,
    category_id: parsed.data.categoryId || null,
    title: parsed.data.title,
    details: parsed.data.details || null,
    budget_idr: parsed.data.budgetIdr,
    status: "open",
  });

  if (error) {
    return {
      status: "error",
      message: `Gagal mengirim permintaan (${error.message}). Pastikan migrasi 202612140006 sudah dijalankan.`,
    };
  }

  revalidatePath("/permintaan");
  return {
    status: "success",
    message:
      "Permintaan Anda sudah tayang! Penjual lokal sekitar dapat langsung menghubungi WhatsApp Anda.",
  };
}
