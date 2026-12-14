import type { MetadataRoute } from "next";
import { getEnvStatus } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getEnvStatus().appUrl.replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/katalog", "/dekat-saya", "/produk/", "/toko/", "/lokasi/"],
        disallow: ["/admin", "/seller", "/masuk", "/daftar", "/api/"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
