"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type ReportActionState = {
  status: "idle" | "error" | "success";
  message: string | null;
};

const reportSchema = z.object({
  targetType: z.enum(["store", "product"]),
  targetId: z.string().uuid(),
  reason: z
    .string()
    .trim()
    .min(3, "Pilih atau tuliskan alasan laporan.")
    .max(120),
  details: z.string().trim().max(500).optional(),
});

export async function submitReportAction(
  _prevState: ReportActionState,
  formData: FormData,
): Promise<ReportActionState> {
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
      message: "Silakan masuk terlebih dahulu untuk mengirim laporan.",
    };
  }

  const parsed = reportSchema.safeParse({
    targetType: formData.get("targetType"),
    targetId: formData.get("targetId"),
    reason: formData.get("reason"),
    details: formData.get("details") ?? undefined,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Isian laporan tidak valid.",
    };
  }

  const { error } = await supabase.from("reports").insert({
    reporter_id: user.id,
    target_type: parsed.data.targetType,
    target_id: parsed.data.targetId,
    reason: parsed.data.reason,
    details: parsed.data.details || null,
    status: "open",
  });

  if (error) {
    return {
      status: "error",
      message: "Gagal mengirim laporan. Silakan coba lagi.",
    };
  }

  revalidatePath("/admin/audit");
  return {
    status: "success",
    message:
      "Laporan Anda telah diterima dan akan ditinjau oleh admin Ghifar Store.",
  };
}
