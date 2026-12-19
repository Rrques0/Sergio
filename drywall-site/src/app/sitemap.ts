import type { MetadataRoute } from "next";
import { serviceArea, services } from "@/config/company";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const paths = [
    "",
    "/services",
    ...services.map((s) => `/services/${s.slug}`),
    "/finish-levels",
    "/gallery",
    "/builders",
    "/service-area",
    ...serviceArea.map((c) => `/service-area/${c.slug}`),
    "/about",
    "/quote",
    "/careers",
  ];
  return paths.map((p) => ({ url: `${base}${p}`, changeFrequency: "monthly", priority: p === "" ? 1 : p === "/quote" ? 0.9 : 0.7 }));
}
