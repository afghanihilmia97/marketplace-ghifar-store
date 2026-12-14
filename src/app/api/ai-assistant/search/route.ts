import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { hasSupabasePublicEnv } from "@/lib/env";
import { runAssistantSearch } from "@/features/ai-assistant/service";

const searchBodySchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(2, "Tulis minimal 2 karakter untuk mencari produk.")
    .max(240, "Pertanyaan maksimal 240 karakter."),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 },
    );
  }

  const parsed = searchBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Masukkan kata kunci pencarian.",
      },
      { status: 400 },
    );
  }

  let userId: string | null = null;
  if (hasSupabasePublicEnv()) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      userId = user?.id ?? null;
    } catch {
      userId = null;
    }
  }

  const forwarded = request.headers.get("x-forwarded-for");
  const clientIp =
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local-client";

  const result = await runAssistantSearch({
    prompt: parsed.data.prompt,
    userId,
    clientKey: clientIp,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json(result.data, { status: 200 });
}
