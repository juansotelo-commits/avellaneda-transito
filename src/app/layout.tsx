import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import "./globals.css";
import { BRAND } from "@/lib/brand";
import ServiceWorker from "@/components/ServiceWorker";

// Barlow: familia inspirada en la señalética de rutas. La condensada va en la marca y los títulos.
const barlow = Barlow({ variable: "--font-barlow", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const barlowCondensed = Barlow_Condensed({ variable: "--font-barlow-condensed", subsets: ["latin"], weight: ["600", "700", "800"] });

// Dirección pública de la app (Vercel la informa al publicar); se usa para los links de la vista previa.
const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: `${BRAND.name} · ${BRAND.tagline}`,
  description: BRAND.description,
  openGraph: {
    type: 'website', locale: 'es_AR', siteName: BRAND.name,
    title: `${BRAND.name} · ${BRAND.tagline}`, description: BRAND.description,
  },
  twitter: { card: 'summary_large_image' },
  // En iPhone, al agregarla a la pantalla de inicio se abre a pantalla completa con este nombre.
  appleWebApp: { capable: true, title: BRAND.shortName, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#000000",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${barlow.variable} ${barlowCondensed.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}<ServiceWorker /></body>
    </html>
  );
}
