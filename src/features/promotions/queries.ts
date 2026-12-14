import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type SellerPromotionItem = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  discountLabel: string | null;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
};

export type PublicPromotionItem = SellerPromotionItem & {
  storeId: string;
  storeName: string;
  storeSlug: string;
};

export async function getSellerPromotions(
  storeId: string,
): Promise<SellerPromotionItem[]> {
  if (!hasSupabasePublicEnv()) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("promotions")
    .select(
      "id, title, slug, description, discount_label, starts_at, ends_at, is_active",
    )
    .eq("store_id", storeId)
    .order("created_at", { ascending: false });

  return (data ?? []).map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    description: p.description,
    discountLabel: p.discount_label,
    startsAt: p.starts_at,
    endsAt: p.ends_at,
    isActive: p.is_active,
  }));
}

export async function getActivePublicPromotions(
  limit = 6,
): Promise<PublicPromotionItem[]> {
  if (!hasSupabasePublicEnv()) return [];
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const { data: promos } = await supabase
    .from("promotions")
    .select(
      "id, store_id, title, slug, description, discount_label, starts_at, ends_at, is_active",
    )
    .eq("is_active", true)
    .lte("starts_at", nowIso)
    .gte("ends_at", nowIso)
    .order("ends_at", { ascending: true })
    .limit(limit);

  const list = promos ?? [];
  if (list.length === 0) return [];

  const storeIds = Array.from(new Set(list.map((p) => p.store_id)));
  const { data: stores } = await supabase
    .from("stores")
    .select("id, name, slug")
    .eq("status", "active")
    .in("id", storeIds);

  const storeMap = new Map(
    (stores ?? []).map((s) => [s.id, { name: s.name, slug: s.slug }]),
  );

  return list
    .map((p) => {
      const store = storeMap.get(p.store_id);
      if (!store) return null;
      return {
        id: p.id,
        storeId: p.store_id,
        storeName: store.name,
        storeSlug: store.slug,
        title: p.title,
        slug: p.slug,
        description: p.description,
        discountLabel: p.discount_label,
        startsAt: p.starts_at,
        endsAt: p.ends_at,
        isActive: p.is_active,
      };
    })
    .filter((item): item is PublicPromotionItem => item !== null);
}
