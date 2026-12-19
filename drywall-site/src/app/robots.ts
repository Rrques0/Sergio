import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  // The static concept preview holds placeholder content: keep it out of search results.
  if (process.env.NEXT_PUBLIC_DEMO === "1") return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/quote/confirmed"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
