import type { Metadata, Viewport } from "next";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { PwaRegister } from "@/components/pwa-register";
import { ElegantCursor } from "@/components/elegant-cursor";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Toledot — Genealogías de la Biblia",
    template: "%s · Toledot",
  },
  description:
    "Explora todas las genealogías de la Biblia: parentescos, edades, años de vida, linajes y citas bíblicas verificadas. Desde Adán hasta Jesús.",
  applicationName: "Toledot",
  keywords: [
    "genealogía bíblica",
    "árbol genealógico Biblia",
    "Matusalén",
    "patriarcas",
    "linaje de Jesús",
    "cronología bíblica",
  ],
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icons/apple-touch-icon.png" }],
  },
  appleWebApp: {
    capable: true,
    title: "Toledot",
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false, email: false, address: false },
  openGraph: {
    title: "Toledot — Genealogías de la Biblia",
    description:
      "Todas las genealogías de la Biblia con edades, parentescos y citas. Desde Adán hasta Jesús.",
    type: "website",
    locale: "es_ES",
    siteName: "Toledot",
    url: "/",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "Toledot — Toda la genealogía de la Biblia en un solo lugar",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Toledot — Genealogías de la Biblia",
    description:
      "Todas las genealogías de la Biblia con edades, parentescos y citas. Desde Adán hasta Jesús.",
    images: ["/og.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f2e8" },
    { media: "(prefers-color-scheme: dark)", color: "#12100c" },
  ],
};

const themeScript = `(function(){try{var t=localStorage.getItem("toledot-theme");if(t!=="light"&&t!=="sepia"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}var r=document.documentElement;r.classList.toggle("dark",t==="dark");r.classList.toggle("sepia",t==="sepia");r.dataset.theme=t;}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh">
        <a
          href="#contenido-principal"
          className="skip-link"
        >
          Saltar al contenido principal
        </a>
        <div className="flex min-h-dvh flex-col">
          <SiteHeader />
          <main id="contenido-principal" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>
          <SiteFooter />
        </div>
        <PwaRegister />
        <ElegantCursor />
      </body>
    </html>
  );
}
