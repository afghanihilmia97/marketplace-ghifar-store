"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getPublicEnv, hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { normalizeWhatsAppNumber } from "@/lib/utils";
import { sanitizeRedirectPath } from "@/features/auth/queries";
import type { AuthActionState } from "@/features/auth/types";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Format email tidak valid."),
  password: z
    .string()
    .min(6, "Kata sandi minimal 6 karakter."),
  next: z.string().optional(),
});

const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Nama lengkap minimal 2 karakter.")
      .max(100, "Nama lengkap maksimal 100 karakter."),
    email: z
      .string()
      .trim()
      .email("Format email tidak valid."),
    phone: z
      .string()
      .trim()
      .max(20, "Nomor WhatsApp terlalu panjang.")
      .optional(),
    password: z
      .string()
      .min(8, "Kata sandi minimal 8 karakter.")
      .max(72, "Kata sandi maksimal 72 karakter."),
    confirmPassword: z.string(),
    next: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok.",
    path: ["confirmPassword"],
  });

function mapAuthError(rawMessage: string): string {
  const lower = rawMessage.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Email atau kata sandi salah. Periksa kembali data masuk Anda.";
  }
  if (lower.includes("email not confirmed")) {
    return "Email Anda belum dikonfirmasi. Cek kotak masuk atau folder spam email Anda.";
  }
  if (lower.includes("user already registered")) {
    return "Email ini sudah terdaftar. Silakan masuk menggunakan akun Anda.";
  }
  if (lower.includes("rate limit") || lower.includes("over_email_send_rate_limit")) {
    return "Batas pengiriman email Supabase tercapai (rate limit). Tunggu beberapa menit atau matikan Confirm Email di Supabase Auth Settings saat development.";
  }
  if (lower.includes("email address") && lower.includes("invalid")) {
    return "Alamat email ditolak oleh Supabase. Gunakan alamat email yang valid (bukan domain dummy seperti test.com).";
  }
  if (lower.includes("signups not allowed") || lower.includes("signup is disabled")) {
    return "Pendaftaran akun baru sedang dinonaktifkan di Supabase Auth Settings.";
  }
  if (lower.includes("database error saving new user")) {
    return "Gagal menyimpan profil pengguna baru ke tabel users (trigger database).";
  }
  if (process.env.NODE_ENV === "development") {
    return `Gagal memproses autentikasi: ${rawMessage}`;
  }
  return "Gagal memproses autentikasi. Silakan coba lagi.";
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!hasSupabasePublicEnv()) {
    return {
      status: "error",
      message: "Konfigurasi Supabase belum lengkap di server.",
    };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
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
      message: "Periksa kembali isian formulir masuk Anda.",
      fieldErrors,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return {
      status: "error",
      message: mapAuthError(error.message),
    };
  }

  revalidatePath("/", "layout");
  const destination = sanitizeRedirectPath(parsed.data.next, "/seller");
  redirect(destination);
}

export async function registerAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!hasSupabasePublicEnv()) {
    return {
      status: "error",
      message: "Konfigurasi Supabase belum lengkap di server.",
    };
  }

  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone") ?? undefined,
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
    next: formData.get("next") ?? undefined,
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
      message: "Periksa kembali isian formulir pendaftaran Anda.",
      fieldErrors,
    };
  }

  const normalizedPhone = parsed.data.phone
    ? normalizeWhatsAppNumber(parsed.data.phone)
    : null;

  if (parsed.data.phone && parsed.data.phone.trim().length > 0 && !normalizedPhone) {
    return {
      status: "error",
      message: "Format nomor WhatsApp tidak valid.",
      fieldErrors: {
        phone: "Gunakan nomor WhatsApp Indonesia yang valid, contoh: 081234567890.",
      },
    };
  }

  const supabase = await createClient();
  const env = getPublicEnv();
  const destination = sanitizeRedirectPath(parsed.data.next, "/seller");
  const emailRedirectTo = `${env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "")}/auth/callback?next=${encodeURIComponent(destination)}`;

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo,
      data: {
        full_name: parsed.data.fullName,
      },
    },
  });

  if (error) {
    return {
      status: "error",
      message: mapAuthError(error.message),
    };
  }

  if (data.user && data.session) {
    if (normalizedPhone) {
      await supabase
        .from("users")
        .update({
          full_name: parsed.data.fullName,
          phone: normalizedPhone,
        })
        .eq("id", data.user.id);
    }

    revalidatePath("/", "layout");
    redirect(destination);
  }

  return {
    status: "success",
    message:
      "Pendaftaran berhasil. Silakan cek email Anda untuk mengonfirmasi akun sebelum masuk.",
  };
}

export async function logoutAction(): Promise<void> {
  if (hasSupabasePublicEnv()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/");
}
