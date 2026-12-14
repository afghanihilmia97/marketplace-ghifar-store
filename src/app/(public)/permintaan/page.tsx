import type { Metadata } from "next";
import { WhatsAppButton } from "@/components/ui/whatsapp-button";
import {
  getActiveCategories,
  getAvailableDistricts,
} from "@/features/catalog/queries";
import { BuyerRequestForm } from "@/features/requests/components/buyer-request-form";
import { hasSupabasePublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { formatIdr } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Papan Permintaan Lokal | Ghifar Store",
  description:
    "Tulis kebutuhan barang atau jasa yang belum Anda temukan di katalog agar penjual lokal sekitar langsung menawarkan lewat WhatsApp.",
};

export default async function BuyerRequestsPage() {
  const [districtsRes, categoriesRes] = await Promise.all([
    getAvailableDistricts(),
    getActiveCategories(),
  ]);

  const districts = districtsRes.ok
    ? districtsRes.data.map((d) => ({
        id: d.id,
        name: d.name,
        cityName: d.city_name,
      }))
    : [];
  const categories = categoriesRes.ok
    ? categoriesRes.data
        .filter((c) => c.parent_id === null)
        .map((c) => ({ id: c.id, name: c.name }))
    : [];

  const districtMap = new Map(
    districts.map((d) => [d.id, `${d.name}, ${d.cityName}`]),
  );
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  let requests: Array<{
    id: string;
    requester_name: string;
    whatsapp_number: string;
    district_id: string | null;
    category_id: string | null;
    title: string;
    details: string | null;
    budget_idr: number | null;
    created_at: string;
  }> = [];

  if (hasSupabasePublicEnv()) {
    try {
      const supabase = await createClient();
      const { data } = await supabase
        .from("buyer_requests")
        .select(
          "id, requester_name, whatsapp_number, district_id, category_id, title, details, budget_idr, created_at",
        )
        .eq("status", "open")
        .order("created_at", { ascending: false })
        .limit(30);
      requests = data ?? [];
    } catch {
      requests = [];
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-6 sm:px-6 sm:py-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
          Papan Permintaan Pembeli Lokal
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-600">
          Belum menemukan barang atau jasa yang dicari? Tulis permintaan Anda di sini agar UMKM dan toko sekitar bisa langsung memberikan penawaran lewat WhatsApp.
        </p>
      </div>

      <BuyerRequestForm districts={districts} categories={categories} />

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-neutral-900">
          Permintaan Aktif ({requests.length})
        </h2>

        {requests.length === 0 ? (
          <div className="rounded-xl border border-neutral-200 bg-white p-6 text-sm text-neutral-600">
            Belum ada permintaan pembeli yang masuk saat ini.
          </div>
        ) : (
          <div className="space-y-3">
            {requests.map((req) => (
              <article
                key={req.id}
                className="flex flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {req.category_id && categoryMap.has(req.category_id) ? (
                      <span className="rounded-md bg-brand-50 px-2 py-0.5 font-semibold text-brand-700">
                        {categoryMap.get(req.category_id)}
                      </span>
                    ) : null}
                    {req.district_id && districtMap.has(req.district_id) ? (
                      <span className="text-neutral-600">
                        {districtMap.get(req.district_id)}
                      </span>
                    ) : null}
                    {req.budget_idr ? (
                      <span className="font-semibold text-neutral-800">
                        Budget: {formatIdr(req.budget_idr)}
                      </span>
                    ) : null}
                  </div>
                  <h3 className="text-base font-bold text-neutral-900">
                    {req.title}
                  </h3>
                  {req.details ? (
                    <p className="text-xs text-neutral-600">{req.details}</p>
                  ) : null}
                  <p className="text-xs text-neutral-500">
                    Diminta oleh {req.requester_name}
                  </p>
                </div>

                <div className="shrink-0">
                  <WhatsAppButton
                    phone={req.whatsapp_number}
                    message={`Halo ${req.requester_name}, saya melihat permintaan Anda "${req.title}" di Ghifar Store dan toko kami bisa membantu menyediakannya.`}
                    label="Tawarkan via WhatsApp"
                    className="min-h-[40px] px-4 text-xs"
                  />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
