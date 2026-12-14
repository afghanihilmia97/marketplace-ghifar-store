import type { Metadata } from "next";
import Link from "next/link";
import { NearYouExplorer } from "@/features/near-you/components/near-you-explorer";
import { getNearYouInitialData } from "@/features/near-you/queries";
import { JsonLdScript } from "@/features/seo/components/json-ld-script";
import { buildBreadcrumbJsonLd } from "@/features/seo/json-ld";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ghifar Near You | Temukan Toko Terdekat",
  description:
    "Cari toko lokal terdekat berdasarkan kecamatan atau radius jarak dengan peta interaktif OpenStreetMap di Ghifar Store.",
};

export default async function NearYouPage() {
  const { districts, stores } = await getNearYouInitialData();

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Beranda", path: "/" },
    { name: "Ghifar Near You", path: "/dekat-saya" },
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-6 sm:px-6 sm:py-10">
      <JsonLdScript data={breadcrumbJsonLd} />

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
          Ghifar Near You
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-600">
          Temukan toko lokal di sekitar Anda berdasarkan kecamatan atau radius jarak. Izin lokasi perangkat bersifat opsional.
        </p>
      </div>

      <NearYouExplorer districts={districts} initialStores={stores} />

      {districts.length > 0 ? (
        <section aria-labelledby="district-links-heading" className="space-y-3">
          <h2
            id="district-links-heading"
            className="text-base font-bold text-neutral-900"
          >
            Jelajahi Berdasarkan Kecamatan
          </h2>
          <div className="flex flex-wrap gap-2">
            {districts.map((d) => (
              <Link
                key={d.id}
                href={`/lokasi/${d.citySlug}/${d.slug}`}
                className="inline-flex min-h-[40px] items-center rounded-lg border border-neutral-200 bg-white px-3.5 text-xs font-semibold text-neutral-800 transition-colors hover:border-brand-600 hover:text-brand-700"
              >
                {d.name}, {d.cityName}
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
