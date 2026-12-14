import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_NAME: z.string().min(1).default("Ghifar Store"),
  NEXT_PUBLIC_APP_TAGLINE: z
    .string()
    .min(1)
    .default("Belanja Dekat, Temukan Toko Sekitar"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_DEFAULT_TIMEZONE: z.string().min(1).default("Asia/Jakarta"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  NEXT_PUBLIC_GA4_MEASUREMENT_ID: z.string().optional(),
});

const serverEnvSchema = publicEnvSchema.extend({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  AI_PROVIDER: z.string().optional(),
  AI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().optional(),
  AI_DAILY_LIMIT_PER_USER: z.coerce.number().int().positive().default(20),
  GOOGLE_SITE_VERIFICATION: z.string().optional(),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function getPublicEnv(): PublicEnv {
  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME || "Ghifar Store",
    NEXT_PUBLIC_APP_TAGLINE:
      process.env.NEXT_PUBLIC_APP_TAGLINE ||
      "Belanja Dekat, Temukan Toko Sekitar",
    NEXT_PUBLIC_APP_URL:
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    NEXT_PUBLIC_DEFAULT_TIMEZONE:
      process.env.NEXT_PUBLIC_DEFAULT_TIMEZONE || "Asia/Jakarta",
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_GA4_MEASUREMENT_ID:
      process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID || undefined,
  });

  if (!parsed.success) {
    const missing = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid public environment variables: ${missing}`);
  }

  return parsed.data;
}

export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() tidak boleh dipanggil di sisi browser/client.");
  }

  const parsed = serverEnvSchema.safeParse({
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME || "Ghifar Store",
    NEXT_PUBLIC_APP_TAGLINE:
      process.env.NEXT_PUBLIC_APP_TAGLINE ||
      "Belanja Dekat, Temukan Toko Sekitar",
    NEXT_PUBLIC_APP_URL:
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    NEXT_PUBLIC_DEFAULT_TIMEZONE:
      process.env.NEXT_PUBLIC_DEFAULT_TIMEZONE || "Asia/Jakarta",
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_GA4_MEASUREMENT_ID:
      process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID || undefined,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    AI_PROVIDER: process.env.AI_PROVIDER || undefined,
    AI_API_KEY: process.env.AI_API_KEY || undefined,
    AI_MODEL: process.env.AI_MODEL || undefined,
    AI_DAILY_LIMIT_PER_USER: process.env.AI_DAILY_LIMIT_PER_USER || 20,
    GOOGLE_SITE_VERIFICATION:
      process.env.GOOGLE_SITE_VERIFICATION || undefined,
  });

  if (!parsed.success) {
    const missing = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid server environment variables: ${missing}`);
  }

  return parsed.data;
}

export function getEnvStatus() {
  const hasSupabaseUrl = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const hasSupabaseAnonKey = Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const hasServiceRoleKey = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  const hasAiProvider = Boolean(process.env.AI_PROVIDER && process.env.AI_API_KEY);
  const hasGa4 = Boolean(process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID);

  return {
    appName: process.env.NEXT_PUBLIC_APP_NAME || "Ghifar Store",
    tagline:
      process.env.NEXT_PUBLIC_APP_TAGLINE ||
      "Belanja Dekat, Temukan Toko Sekitar",
    appUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    timezone: process.env.NEXT_PUBLIC_DEFAULT_TIMEZONE || "Asia/Jakarta",
    supabaseClientConfigured: hasSupabaseUrl && hasSupabaseAnonKey,
    supabaseAdminConfigured: hasSupabaseUrl && hasServiceRoleKey,
    aiProviderConfigured: hasAiProvider,
    ga4Configured: hasGa4,
  };
}

export function hasSupabasePublicEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function hasSupabaseAdminEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
}
