import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

const clickEventSchema = z.object({
  eventType: z.enum([
    "product_view",
    "store_view",
    "whatsapp_click",
    "map_direction_click",
    "phone_click",
  ]),
  storeId: z.string().uuid().optional().nullable(),
  productId: z.string().uuid().optional().nullable(),
  districtId: z.string().uuid().optional().nullable(),
  source: z.string().trim().max(80).optional().nullable(),
});

export async function POST(request: NextRequest) {
  if (!hasSupabasePublicEnv()) {
    return NextResponse.json({ ok: false }, { status: 200 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = clickEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid payload" }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    await supabase.from("click_events").insert({
      event_type: parsed.data.eventType,
      store_id: parsed.data.storeId ?? null,
      product_id: parsed.data.productId ?? null,
      district_id: parsed.data.districtId ?? null,
      user_id: user?.id ?? null,
      source: parsed.data.source ?? "web",
    });

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
