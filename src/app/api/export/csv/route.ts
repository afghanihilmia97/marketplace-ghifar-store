import { NextResponse, type NextRequest } from "next/server";
import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

function csvCell(value: unknown): string {
  const str = String(value ?? "").replace(/"/g, '""');
  return `"${str}"`;
}

function buildCsv(headers: string[], rows: unknown[][]): string {
  const lines = [
    headers.map(csvCell).join(","),
    ...rows.map((r) => r.map(csvCell).join(",")),
  ];
  return lines.join("\r\n");
}

export async function GET(request: NextRequest) {
  if (!hasSupabasePublicEnv()) {
    return NextResponse.json({ error: "Supabase belum siap." }, { status: 503 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  const type = new URL(request.url).searchParams.get("type") ?? "";

  if (type === "seller_products") {
    const { data: store } = await supabase
      .from("stores")
      .select("id, slug")
      .eq("owner_id", user.id)
      .limit(1)
      .maybeSingle();

    if (!store) {
      return NextResponse.json({ error: "Toko tidak ditemukan." }, { status: 404 });
    }

    const { data: products } = await supabase
      .from("products")
      .select("id, title, price_idr, unit, status, short_description")
      .eq("store_id", store.id)
      .order("created_at", { ascending: false });

    const csv = buildCsv(
      ["title", "price_idr", "unit", "status", "short_description"],
      (products ?? []).map((p) => [
        p.title,
        p.price_idr,
        p.unit,
        p.status,
        p.short_description ?? "",
      ]),
    );

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="produk-${store.slug}.csv"`,
      },
    });
  }

  if (profile?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (type === "admin_stores") {
    const { data: stores } = await supabase
      .from("stores")
      .select("name, slug, whatsapp_number, status, is_verified, is_featured, referral_code, created_at")
      .order("created_at", { ascending: false });

    const csv = buildCsv(
      ["name", "slug", "whatsapp_number", "status", "is_verified", "is_featured", "referral_code", "created_at"],
      (stores ?? []).map((s) => [
        s.name,
        s.slug,
        s.whatsapp_number ?? "",
        s.status,
        s.is_verified,
        s.is_featured,
        s.referral_code ?? "",
        s.created_at,
      ]),
    );

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="ghifar-stores-export.csv"',
      },
    });
  }

  if (type === "admin_searches") {
    const { data: logs } = await supabase
      .from("search_logs")
      .select("query_text, result_count, created_at")
      .order("created_at", { ascending: false })
      .limit(1000);

    const csv = buildCsv(
      ["query_text", "result_count", "created_at"],
      (logs ?? []).map((l) => [l.query_text, l.result_count, l.created_at]),
    );

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="ghifar-search-logs.csv"',
      },
    });
  }

  return NextResponse.json({ error: "Tipe export tidak dikenal." }, { status: 400 });
}
