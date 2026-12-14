import { cache } from "react";
import { redirect } from "next/navigation";
import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { AuthUserProfile } from "@/features/auth/types";

export function sanitizeRedirectPath(
  rawPath: string | null | undefined,
  fallback = "/seller",
): string {
  if (!rawPath) return fallback;
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return fallback;
  }
  return trimmed;
}

export const getCurrentUserProfile = cache(
  async (): Promise<AuthUserProfile | null> => {
    if (!hasSupabasePublicEnv()) {
      return null;
    }

    try {
      const supabase = await createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        return null;
      }

      const { data: profile } = await supabase
        .from("users")
        .select("id, email, full_name, phone, avatar_url, role, is_active")
        .eq("id", user.id)
        .maybeSingle();

      if (!profile) {
        return {
          id: user.id,
          email: user.email ?? "",
          fullName:
            typeof user.user_metadata?.full_name === "string"
              ? user.user_metadata.full_name
              : null,
          phone: null,
          avatarUrl: null,
          role: "customer",
          isActive: true,
        };
      }

      return {
        id: profile.id,
        email: profile.email,
        fullName: profile.full_name,
        phone: profile.phone,
        avatarUrl: profile.avatar_url,
        role: profile.role,
        isActive: profile.is_active,
      };
    } catch {
      return null;
    }
  },
);

export async function requireAuthenticatedUser(
  nextPath = "/seller",
): Promise<AuthUserProfile> {
  const user = await getCurrentUserProfile();
  if (!user) {
    const safeNext = sanitizeRedirectPath(nextPath, "/seller");
    redirect(`/masuk?next=${encodeURIComponent(safeNext)}`);
  }
  if (!user.isActive) {
    redirect("/masuk?error=akun-nonaktif");
  }
  return user;
}

export async function requireAdminUser(
  nextPath = "/admin",
): Promise<AuthUserProfile> {
  const user = await requireAuthenticatedUser(nextPath);
  if (user.role !== "admin") {
    redirect("/seller");
  }
  return user;
}
