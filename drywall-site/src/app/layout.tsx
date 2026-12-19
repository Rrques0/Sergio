import type { Metadata, Viewport } from "next";
import { Archivo, Inter } from "next/font/google";
import { company } from "@/config/company";
import { siteUrl, withBase } from "@/lib/site";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo", display: "swap", weight: ["500", "600", "700", "800", "900"] });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  ...(process.env.NEXT_PUBLIC_DEMO === "1" ? { robots: { index: false, follow: false } } : {}),
  metadataBase: new URL(siteUrl()),
  title: {
    default: `${company.name} | Drywall Repair & Finishing in Tulsa, OK`,
    template: `%s | ${company.name}`,
  },
  description:
    "Family-run Tulsa drywall company. A construction manager runs every job: call back within 1 hour, quote within 24 hours, clean job sites. Repair, hang & finish, texture matching, remodels, and builder work.",
  openGraph: { type: "website", siteName: company.name, locale: "en_US", images: [{ url: company.logoFullPath, width: 876, height: 840, alt: `${company.name} logo` }] },
  icons: { icon: [{ url: withBase("/brand/favicon-64.png"), sizes: "64x64" }, { url: withBase("/brand/icon-192.png"), sizes: "192x192" }], apple: withBase("/brand/apple-touch-icon.png") },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#121417",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${archivo.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}
