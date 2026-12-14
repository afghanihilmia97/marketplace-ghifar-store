import type { Metadata } from "next";
import { AssistantClient } from "@/features/ai-assistant/components/assistant-client";
import { JsonLdScript } from "@/features/seo/components/json-ld-script";
import { buildBreadcrumbJsonLd } from "@/features/seo/json-ld";

export const metadata: Metadata = {
  title: "Asisten Belanja Lokal | Ghifar Store",
  description:
    "Cari produk lokal menggunakan bahasa sehari-hari Indonesia langsung dari katalog nyata toko sekitar Anda di Ghifar Store.",
};

export default function AssistantPage() {
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Beranda", path: "/" },
    { name: "Asisten Belanja", path: "/asisten" },
  ]);

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
      <JsonLdScript data={breadcrumbJsonLd} />

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
          Asisten Belanja Lokal
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-neutral-600">
          Ketik kebutuhan belanja Anda dalam bahasa sehari-hari beserta kisaran harga atau kecamatan. Hasil pencarian selalu mengambil data nyata dari database katalog Ghifar Store.
        </p>
      </div>

      <AssistantClient />
    </div>
  );
}
