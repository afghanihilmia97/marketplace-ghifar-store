import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ghifar Store - Belanja Dekat, Temukan Toko Sekitar",
    short_name: "Ghifar Store",
    description:
      "Marketplace hyperlocal Indonesia untuk menemukan toko lokal dan produk terdekat langsung lewat WhatsApp.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAFAF8",
    theme_color: "#0F5132",
    lang: "id",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
