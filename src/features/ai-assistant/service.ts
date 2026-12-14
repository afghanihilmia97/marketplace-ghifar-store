import "server-only";
import { createHash } from "crypto";
import { hasSupabaseAdminEnv, hasSupabasePublicEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { formatIdr } from "@/lib/utils";
import { parseIndonesianShoppingIntent } from "@/features/ai-assistant/intent-parser";
import type {
  AssistantSearchResponse,
  ExtractedShoppingIntent,
  GroundedProductRecommendation,
} from "@/features/ai-assistant/types";
import type { AvailabilityStatus } from "@/types/database";

const memoryRateLimit = new Map<string, { day: string; count: number }>();

function getJakartaDateKey(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function hashIdentifier(raw: string): string {
  return createHash("sha256").update(raw).digest("hex").slice(0, 24);
}

function checkAndConsumeRateLimit(identifier: string): {
  allowed: boolean;
  remaining: number;
  limit: number;
} {
  const limit = Math.max(
    1,
    Number(process.env.AI_DAILY_LIMIT_PER_USER || 20) || 20,
  );
  const today = getJakartaDateKey();
  const key = hashIdentifier(identifier);
  const entry = memoryRateLimit.get(key);

  if (!entry || entry.day !== today) {
    memoryRateLimit.set(key, { day: today, count: 1 });
    return { allowed: true, remaining: limit - 1, limit };
  }

  if (entry.count >= limit) {
    return { allowed: false, remaining: 0, limit };
  }

  entry.count += 1;
  return { allowed: true, remaining: limit - entry.count, limit };
}

async function tryExtractIntentWithExternalLlm(
  prompt: string,
  knownDistricts: string[],
): Promise<{
  intent: ExtractedShoppingIntent;
  provider: string;
  model: string;
} | null> {
  const provider = process.env.AI_PROVIDER?.trim().toLowerCase();
  const apiKey = process.env.AI_API_KEY?.trim();
  const model = process.env.AI_MODEL?.trim();

  if (!provider || !apiKey || !model) {
    return null;
  }

  if (provider !== "openai" && provider !== "openai-compatible") {
    return null;
  }

  const endpoint =
    process.env.AI_BASE_URL?.trim() || "https://api.openai.com/v1/chat/completions";

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              `Ekstrak intent pencarian belanja lokal Indonesia menjadi JSON dengan field: keywords (array string maks 5), maxPriceIdr (number|null), minPriceIdr (number|null), districtQuery (string|null dari daftar: ${knownDistricts.join(", ")}), openOnly (boolean), inStockOnly (boolean). Jangan mengarang data produk.`,
          },
          { role: "user", content: prompt },
        ],
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);
    if (!response.ok) return null;

    const json = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = json.choices?.[0]?.message?.content;
    if (!content) return null;

    const parsed = JSON.parse(content) as Partial<ExtractedShoppingIntent>;
    return {
      provider,
      model,
      intent: {
        keywords: Array.isArray(parsed.keywords)
          ? parsed.keywords.filter((k): k is string => typeof k === "string").slice(0, 6)
          : [],
        maxPriceIdr:
          typeof parsed.maxPriceIdr === "number" && parsed.maxPriceIdr > 0
            ? Math.round(parsed.maxPriceIdr)
            : null,
        minPriceIdr:
          typeof parsed.minPriceIdr === "number" && parsed.minPriceIdr > 0
            ? Math.round(parsed.minPriceIdr)
            : null,
        districtQuery:
          typeof parsed.districtQuery === "string" && parsed.districtQuery.trim()
            ? parsed.districtQuery.trim()
            : null,
        openOnly: Boolean(parsed.openOnly),
        inStockOnly: Boolean(parsed.inStockOnly),
      },
    };
  } catch {
    return null;
  }
}

export async function runAssistantSearch(input: {
  prompt: string;
  userId: string | null;
  clientKey: string;
}): Promise<
  | { ok: true; data: AssistantSearchResponse }
  | { ok: false; status: number; error: string }
> {
  if (!hasSupabasePublicEnv()) {
    return {
      ok: false,
      status: 503,
      error: "Konfigurasi database Supabase belum siap.",
    };
  }

  const rate = checkAndConsumeRateLimit(input.userId ?? input.clientKey);
  if (!rate.allowed) {
    return {
      ok: false,
      status: 429,
      error: `Batas harian pencarian AI (${rate.limit} kali/hari) telah tercapai. Anda tetap dapat menggunakan halaman Katalog.`,
    };
  }

  const startedAt = Date.now();
  const supabase = await createClient();

  const { data: districtRows } = await supabase
    .from("districts")
    .select("id, name, city_name")
    .eq("is_active", true);

  const districts = districtRows ?? [];
  const districtNames = districts.map((d) => d.name);

  const llmResult = await tryExtractIntentWithExternalLlm(
    input.prompt,
    districtNames,
  );
  const usedFallback = !llmResult;
  const intent =
    llmResult?.intent ??
    parseIndonesianShoppingIntent(input.prompt, districtNames);
  const providerName = llmResult?.provider ?? "database-fts-fallback";
  const modelName = llmResult?.model ?? null;

  const { data: activeStores } = await supabase
    .from("stores")
    .select("id, name, slug, whatsapp_number, is_verified, is_open_now")
    .eq("status", "active");

  const storesList = activeStores ?? [];
  if (storesList.length === 0) {
    return {
      ok: true,
      data: {
        summary:
          "Saat ini belum ada toko aktif di database Ghifar Store yang cocok dengan pencarian Anda.",
        intent,
        products: [],
        usedFallback,
        provider: providerName,
        remainingQuota: rate.remaining,
        disclaimer:
          "Semua rekomendasi bersumber langsung dari katalog database nyata Ghifar Store.",
      },
    };
  }

  const storeMap = new Map(storesList.map((s) => [s.id, s]));
  const districtMap = new Map(districts.map((d) => [d.id, d]));

  const { data: locationRows } = await supabase
    .from("store_locations")
    .select("store_id, district_id, is_primary")
    .in("store_id", storesList.map((s) => s.id))
    .order("is_primary", { ascending: false });

  const storeDistrictMap = new Map<
    string,
    { districtId: string; districtName: string; cityName: string }
  >();
  for (const loc of locationRows ?? []) {
    if (!storeDistrictMap.has(loc.store_id)) {
      const dist = districtMap.get(loc.district_id);
      if (dist) {
        storeDistrictMap.set(loc.store_id, {
          districtId: dist.id,
          districtName: dist.name,
          cityName: dist.city_name,
        });
      }
    }
  }

  let eligibleStoreIds = storesList.map((s) => s.id);
  if (intent.openOnly) {
    eligibleStoreIds = eligibleStoreIds.filter(
      (id) => storeMap.get(id)?.is_open_now === true,
    );
  }
  if (intent.districtQuery) {
    const target = intent.districtQuery.toLowerCase();
    eligibleStoreIds = eligibleStoreIds.filter((id) =>
      storeDistrictMap
        .get(id)
        ?.districtName.toLowerCase()
        .includes(target),
    );
  }

  if (eligibleStoreIds.length === 0) {
    return {
      ok: true,
      data: {
        summary:
          "Belum ditemukan toko aktif yang sesuai dengan filter lokasi atau status buka pada kueri Anda.",
        intent,
        products: [],
        usedFallback,
        provider: providerName,
        remainingQuota: rate.remaining,
        disclaimer:
          "Semua rekomendasi bersumber langsung dari katalog database nyata Ghifar Store.",
      },
    };
  }

  let productQuery = supabase
    .from("products")
    .select(
      "id, store_id, category_id, title, slug, short_description, description, price_idr, unit",
    )
    .eq("status", "published")
    .in("store_id", eligibleStoreIds)
    .order("updated_at", { ascending: false })
    .limit(60);

  if (intent.maxPriceIdr !== null) {
    productQuery = productQuery.lte("price_idr", intent.maxPriceIdr);
  }
  if (intent.minPriceIdr !== null) {
    productQuery = productQuery.gte("price_idr", intent.minPriceIdr);
  }

  const { data: rawProducts } = await productQuery;
  const productRows = rawProducts ?? [];

  const categoryIds = Array.from(new Set(productRows.map((p) => p.category_id)));
  const productIds = productRows.map((p) => p.id);

  const [categoriesRes, imagesRes, availabilityRes] = await Promise.all([
    categoryIds.length > 0
      ? supabase.from("categories").select("id, name").in("id", categoryIds)
      : Promise.resolve({ data: [] }),
    productIds.length > 0
      ? supabase
          .from("product_images")
          .select("product_id, url, is_primary, sort_order")
          .in("product_id", productIds)
          .order("is_primary", { ascending: false })
          .order("sort_order", { ascending: true })
      : Promise.resolve({ data: [] }),
    productIds.length > 0
      ? supabase
          .from("product_availability")
          .select("product_id, stock_qty, status, last_confirmed_at")
          .in("product_id", productIds)
      : Promise.resolve({ data: [] }),
  ]);

  const categoryMap = new Map(
    (categoriesRes.data ?? []).map((c) => [c.id, c.name]),
  );
  const imageMap = new Map<string, string>();
  for (const img of imagesRes.data ?? []) {
    if (!imageMap.has(img.product_id)) {
      imageMap.set(img.product_id, img.url);
    }
  }
  const availMap = new Map(
    (availabilityRes.data ?? []).map((a) => [a.product_id, a]),
  );

  // Skor kecocokan berbasis kata kunci nyata (judul, deskripsi, kategori, nama toko)
  const scored = productRows
    .map((p) => {
      const store = storeMap.get(p.store_id);
      if (!store) return null;
      const avail = availMap.get(p.id);
      if (intent.inStockOnly && avail?.status === "out_of_stock") {
        return null;
      }

      const categoryName = categoryMap.get(p.category_id) ?? "Lainnya";
      const haystack = `${p.title} ${p.short_description ?? ""} ${p.description ?? ""} ${categoryName} ${store.name}`.toLowerCase();

      let score = 0;
      if (intent.keywords.length === 0) {
        score = 1;
      } else {
        for (const kw of intent.keywords) {
          if (p.title.toLowerCase().includes(kw)) score += 3;
          else if (haystack.includes(kw)) score += 1;
        }
      }

      if (score === 0) return null;

      const distInfo = storeDistrictMap.get(p.store_id);
      const item: GroundedProductRecommendation = {
        id: p.id,
        title: p.title,
        slug: p.slug,
        priceIdr: p.price_idr,
        unit: p.unit,
        shortDescription: p.short_description,
        categoryName,
        storeId: store.id,
        storeName: store.name,
        storeSlug: store.slug,
        storeWhatsapp: store.whatsapp_number,
        storeIsOpenNow: store.is_open_now,
        storeIsVerified: store.is_verified,
        districtName: distInfo?.districtName ?? null,
        cityName: distInfo?.cityName ?? null,
        stockQty: avail?.stock_qty ?? null,
        availabilityStatus: (avail?.status as AvailabilityStatus) ?? null,
        lastConfirmedAt: avail?.last_confirmed_at ?? null,
        primaryImageUrl: imageMap.get(p.id) ?? null,
      };

      return { item, score };
    })
    .filter(
      (entry): entry is { item: GroundedProductRecommendation; score: number } =>
        entry !== null,
    )
    .sort((a, b) => b.score - a.score || a.item.priceIdr - b.item.priceIdr)
    .slice(0, 8)
    .map((entry) => entry.item);

  const filterNotes: string[] = [];
  if (intent.keywords.length > 0) {
    filterNotes.push(`kata kunci "${intent.keywords.join(" ")}"`);
  }
  if (intent.maxPriceIdr !== null) {
    filterNotes.push(`maksimal ${formatIdr(intent.maxPriceIdr)}`);
  }
  if (intent.districtQuery) {
    filterNotes.push(`wilayah ${intent.districtQuery}`);
  }
  if (intent.openOnly) {
    filterNotes.push("toko sedang buka");
  }

  const summary =
    scored.length > 0
      ? `Ditemukan ${scored.length} produk nyata di katalog Ghifar Store${filterNotes.length > 0 ? ` untuk ${filterNotes.join(", ")}` : ""}. Periksa waktu konfirmasi stok masing-masing toko sebelum memesan lewat WhatsApp.`
      : `Belum ditemukan produk yang cocok di katalog Ghifar Store${filterNotes.length > 0 ? ` untuk ${filterNotes.join(", ")}` : ""}. Coba kata kunci lebih umum atau longgarkan batas harga.`;

  const latencyMs = Date.now() - startedAt;

  // Catat log pencarian AI di server (non-blocking)
  if (hasSupabaseAdminEnv()) {
    try {
      const admin = createAdminClient();
      await admin.from("ai_search_logs").insert({
        user_id: input.userId,
        session_hash: hashIdentifier(input.clientKey),
        prompt_text: input.prompt,
        extracted_intent: intent,
        matched_product_ids: scored.map((p) => p.id),
        result_count: scored.length,
        provider: providerName,
        model: modelName,
        used_fallback: usedFallback,
        latency_ms: latencyMs,
      });
    } catch {
      // Jangan blokir respons jika logging gagal
    }
  }

  return {
    ok: true,
    data: {
      summary,
      intent,
      products: scored,
      usedFallback,
      provider: providerName,
      remainingQuota: rate.remaining,
      disclaimer:
        "Seluruh produk, harga, toko, dan waktu pembaruan stok bersumber langsung dari database Ghifar Store tanpa data karangan.",
    },
  };
}
