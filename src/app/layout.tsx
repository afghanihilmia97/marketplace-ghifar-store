import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import { JsonLdScript } from "@/features/seo/components/json-ld-script";
import {
  buildOrganizationJsonLd,
  buildWebsiteJsonLd,
} from "@/features/seo/json-ld";
import { getEnvStatus } from "@/lib/env";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export function generateMetadata(): Metadata {
  const env = getEnvStatus();
  const siteUrl = env.appUrl.replace(/\/$/, "");
  const googleVerification = process.env.GOOGLE_SITE_VERIFICATION || undefined;

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: "Ghifar Store | Belanja Dekat, Temukan Toko Sekitar",
      template: "%s | Ghifar Store",
    },
    description:
      "Temukan toko lokal, produk harian, kuliner, elektronik, dan jasa terdekat di sekitar Anda langsung lewat WhatsApp di Ghifar Store.",
    openGraph: {
      type: "website",
      locale: "id_ID",
      url: siteUrl,
      siteName: "Ghifar Store",
      title: "Ghifar Store | Belanja Dekat, Temukan Toko Sekitar",
      description:
        "Marketplace hyperlocal Indonesia untuk menemukan toko dan produk terdekat langsung lewat WhatsApp.",
    },
    twitter: {
      card: "summary_large_image",
      title: "Ghifar Store | Belanja Dekat, Temukan Toko Sekitar",
      description:
        "Temukan toko lokal dan produk terdekat di sekitar Anda langsung lewat WhatsApp.",
    },
    verification: googleVerification
      ? { google: googleVerification }
      : undefined,
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const ga4Id = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID;

  return (
    <html lang="id" className={plusJakarta.variable}>
      <body className="min-h-screen bg-canvas font-sans text-neutral-900">
        <JsonLdScript data={buildOrganizationJsonLd()} />
        <JsonLdScript data={buildWebsiteJsonLd()} />

        {ga4Id ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${ga4Id}');`}
            </Script>
          </>
        ) : null}

        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brand-600 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white"
        >
          Lewati ke konten utama
        </a>
        {children}
      </body>
    </html>
  );
}
